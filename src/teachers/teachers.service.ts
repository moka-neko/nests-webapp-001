import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TeacherApplicationStatus } from '@prisma/client';
import { GoogleMeetService } from '../google/google-meet.service';
import { LineService } from '../line/line.service';
import { MailService } from '../mail/mail.service';
import {
  buildInterviewInvitationLineMessage,
  buildOperatorInterviewInvitationMessage,
  buildOperatorMeetingUrlRegisteredMessage,
  buildOperatorTeacherApplicationMessage,
  buildTeacherHiredLineMessage,
  buildTeacherMeetingUrlLineMessage,
  buildTeacherRejectedLineMessage,
} from '../notification/notification-templates';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTeacherApplicationDto } from './dto/create-teacher.dto';
import { InterviewCandidateWindowDto } from './dto/interview-candidate-window.dto';
import { IssueMeetingDto } from './dto/issue-meeting.dto';
import { WeeklyInterviewsResponseDto } from './dto/weekly-interviews-response.dto';
import { UpdateTeacherApplicationDto } from './dto/update-teacher.dto';
import { UpdateTeacherMeetingUrlDto } from './dto/update-teacher-meeting-url.dto';
import { UpdateTeacherStatusDto } from './dto/update-teacher-status.dto';
import { TeacherApplicationResponseDto } from './dto/teacher-application-response.dto';
import {
  TeacherResumeInputDto,
  TeacherResumeResponseDto,
} from './dto/teacher-resume.dto';
import {
  getInterviewCandidateWindow as buildInterviewCandidateWindow,
  getTokyoWeekDates,
  isValidYmd,
  normalizeEditableCandidateDates,
  normalizeInterviewCandidateDates,
} from './interview-calendar';
import { findWeeklyInterviewApplications } from './weekly-interviews';

type TeacherApplicationWithResume = Prisma.TeacherApplicationGetPayload<{
  include: { resume: true };
}>;

@Injectable()
export class TeachersService {
  private readonly logger = new Logger(TeachersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly lineService: LineService,
    private readonly mailService: MailService,
    private readonly googleMeetService: GoogleMeetService,
  ) {}

  /** 応募フォームに表示する面接候補日（任意・1週間） */
  getInterviewCandidateWindow(
    now: Date = new Date(),
  ): InterviewCandidateWindowDto {
    return buildInterviewCandidateWindow(now);
  }

  /** API #1: 先生の新規応募を受け付け、DBへ保存し通知を行う */
  async create(
    dto: CreateTeacherApplicationDto,
    now: Date = new Date(),
  ): Promise<TeacherApplicationResponseDto> {
    const { resume, ...data } = dto;
    const interviewCandidateDates = this.resolveCandidateDates(
      dto.interviewCandidateDates ?? [],
      now,
    );
    const record = await this.prisma.teacherApplication.create({
      data: {
        ...data,
        interviewCandidateDates,
        resume: resume ? { create: toResumeData(resume) } : undefined,
      },
      include: { resume: true },
    });

    const response = toResponse(record);
    await this.notifyNewApplication(response).catch((err: unknown) => {
      this.logger.error('Failed to send new application notifications', err);
    });

    return response;
  }

  /** API #7: 先生の応募データ一覧を取得する */
  async findAll(): Promise<TeacherApplicationResponseDto[]> {
    const records = await this.prisma.teacherApplication.findMany({
      orderBy: { submittedAt: 'desc' },
      include: { resume: true },
    });
    return records.map(toResponse);
  }

  /** 先生の応募データを ID で取得する */
  async findOne(id: string): Promise<TeacherApplicationResponseDto> {
    return toResponse(await this.findOneOrFail(id));
  }

  /** API #2: 先生の選考ステータスを更新し、メール/LINE通知を行う */
  async updateStatus(
    id: string,
    dto: UpdateTeacherStatusDto,
  ): Promise<TeacherApplicationResponseDto> {
    await this.findOneOrFail(id);
    const updated = await this.prisma.teacherApplication.update({
      where: { id },
      data: { status: dto.status },
      include: { resume: true },
    });

    const response = toResponse(updated);
    await this.notifyStatusChange(response).catch((err: unknown) => {
      this.logger.error('Failed to send status change notifications', err);
    });

    return response;
  }

  /**
   * 面接URLを手入力で登録し、応募者と運営へ通知する。
   * 確定面接日時が保存されていれば「日時＋URL」、なければ「URLだけ」の案内を送る。
   */
  async updateMeetingUrl(
    id: string,
    dto: UpdateTeacherMeetingUrlDto,
  ): Promise<TeacherApplicationResponseDto> {
    const record = await this.findOneOrFail(id);
    // SPEC-020：日時つきの案内になるのに確定面接日時が過去なら、保存の前にエラーにする
    this.assertScheduledAtNotPast(record.interviewScheduledAt);
    const updated = await this.prisma.teacherApplication.update({
      where: { id },
      data: { meetingUrl: dto.meetingUrl },
      include: { resume: true },
    });

    const response = toResponse(updated);
    const notification = response.interviewScheduledAt
      ? this.notifyMeeting(response)
      : this.notifyMeetingUrlRegistered(response);
    await notification.catch((err: unknown) => {
      this.logger.error('Failed to send meeting URL notifications', err);
    });

    return response;
  }

  /** API #8: 先生の基本情報と面接日程を更新する */
  async update(
    id: string,
    dto: UpdateTeacherApplicationDto,
  ): Promise<TeacherApplicationResponseDto> {
    await this.findOneOrFail(id);
    const { resume, interviewCandidateDates, interviewScheduledAt, ...rest } =
      dto;
    const resumeData = resume ? toResumeData(resume) : undefined;
    const updated = await this.prisma.teacherApplication.update({
      where: { id },
      data: {
        ...rest,
        resume: resumeData
          ? { upsert: { create: resumeData, update: resumeData } }
          : undefined,
        ...(interviewCandidateDates !== undefined
          ? {
              interviewCandidateDates: this.resolveEditableCandidateDates(
                interviewCandidateDates,
              ),
            }
          : {}),
        ...(interviewScheduledAt !== undefined
          ? {
              interviewScheduledAt: interviewScheduledAt
                ? new Date(interviewScheduledAt)
                : null,
            }
          : {}),
      },
      include: { resume: true },
    });
    return toResponse(updated);
  }

  /**
   * 面接日程調整ページ用: 指定日（YYYY-MM-DD、省略時は今日）を含む週に
   * 面接候補日がある選考中の応募者一覧
   */
  async findWeeklyInterviews(
    week?: string,
    now: Date = new Date(),
  ): Promise<WeeklyInterviewsResponseDto> {
    if (week !== undefined && !isValidYmd(week)) {
      throw new BadRequestException(
        'week は YYYY-MM-DD 形式で指定してください',
      );
    }
    const base = week ? new Date(`${week}T12:00:00+09:00`) : now;
    const weekDates = getTokyoWeekDates(base);
    const applications = await findWeeklyInterviewApplications(
      this.prisma,
      weekDates,
    );
    return {
      weekStart: weekDates[0],
      weekEnd: weekDates[6],
      applications: applications.map((application) => ({
        ...toResponse(application),
        earliestCandidateDate: application.earliestCandidateDate,
      })),
    };
  }

  /**
   * 面接URLを発行（Google Meet）または手動登録し、応募者と運営へ通知する。
   * 確定面接日時が保存されていることが前提。
   */
  async issueMeeting(
    id: string,
    dto: IssueMeetingDto,
  ): Promise<TeacherApplicationResponseDto> {
    const record = await this.findOneOrFail(id);
    if (!record.interviewScheduledAt) {
      throw new BadRequestException(
        '確定面接日時を保存してから面接URLを発行してください',
      );
    }
    // SPEC-020：案内を送るとき（notify が true）だけ、確定面接日時が過去ならエラー（Q-019）。
    // 保存の前、Google の予定を作る前に行う（Q-020）
    const notify = dto.notify ?? true;
    if (notify) {
      this.assertScheduledAtNotPast(record.interviewScheduledAt);
    }

    let meetingUrl = dto.meetingUrl;
    let meetingEventId = record.meetingEventId;
    if (!meetingUrl) {
      if (!this.googleMeetService.isConfigured()) {
        throw new BadRequestException(
          'Google Meet 連携が未設定です。面接URLを手動で入力してください',
        );
      }
      try {
        const result = await this.googleMeetService.createOrUpdateMeeting({
          eventId: record.meetingEventId,
          summary: `面接: ${record.nameKanji} 様`,
          description: `友達先生日本語会話教室 先生応募の面接\n応募者: ${record.nameKanji}（${record.email}）`,
          start: record.interviewScheduledAt,
          attendeeEmail: record.email,
        });
        meetingUrl = result.meetingUrl;
        meetingEventId = result.eventId;
      } catch (err) {
        this.logger.error('Failed to issue Google Meet URL', err);
        throw new BadRequestException(
          'Google Meet の URL 発行に失敗しました。時間をおいて再試行するか、URLを手動で入力してください',
        );
      }
    }

    const updated = await this.prisma.teacherApplication.update({
      where: { id },
      data: { meetingUrl, meetingEventId },
    });

    // 履歴書は変わらないので、取得済みの値を使う（serene-hopper 側のテストが update の引数を固定しているため include を付けない）
    const response = toResponse({ ...updated, resume: record.resume });
    if (notify) {
      await this.notifyMeeting(response).catch((err: unknown) => {
        this.logger.error(
          'Failed to send interview meeting notifications',
          err,
        );
      });
    }

    return response;
  }

  /** API #9: 指定した先生の応募データを削除する */
  async remove(id: string): Promise<void> {
    await this.findOneOrFail(id);
    await this.prisma.teacherApplication.delete({ where: { id } });
  }

  /** 確定面接日時が今より過去ならエラー（ちょうど今は過去でない）。日時がないときは何もしない（SPEC-020） */
  private assertScheduledAtNotPast(interviewScheduledAt: Date | null): void {
    if (interviewScheduledAt && interviewScheduledAt.getTime() < Date.now()) {
      throw new BadRequestException(
        '確定面接日時が過去になっています。日時を直してから面接URLを登録してください',
      );
    }
  }

  private resolveCandidateDates(dates: string[], now: Date): string[] {
    const result = normalizeInterviewCandidateDates(dates, now);
    if ('error' in result) {
      throw new BadRequestException(result.error);
    }
    return result.dates;
  }

  private resolveEditableCandidateDates(dates: string[]): string[] {
    const result = normalizeEditableCandidateDates(dates);
    if ('error' in result) {
      throw new BadRequestException(result.error);
    }
    return result.dates;
  }

  private async findOneOrFail(id: string) {
    const record = await this.prisma.teacherApplication.findUnique({
      where: { id },
      include: { resume: true },
    });
    if (!record) {
      throw new NotFoundException(`TeacherApplication id=${id} not found`);
    }
    return record;
  }

  private async notifyNewApplication(
    record: TeacherApplicationResponseDto,
  ): Promise<void> {
    const groupMessage = buildOperatorTeacherApplicationMessage(
      record.nameKanji,
      record.email,
      record.resumeUrl,
      record.interviewCandidateDates,
    );
    await this.runNotifications([
      this.lineService.pushMessageToGroup(groupMessage),
      this.mailService.sendTeacherApplicationConfirmation(
        record.email,
        record.id,
      ),
    ]);
  }

  private async notifyMeeting(
    record: TeacherApplicationResponseDto,
  ): Promise<void> {
    if (!record.meetingUrl || !record.interviewScheduledAt) return;
    const { nameKanji, interviewScheduledAt, meetingUrl } = record;
    const tasks: Promise<unknown>[] = [
      this.mailService.sendTeacherInterviewInvitation(
        record.email,
        nameKanji,
        interviewScheduledAt,
        meetingUrl,
      ),
      this.lineService.pushMessageToGroup(
        buildOperatorInterviewInvitationMessage(
          nameKanji,
          interviewScheduledAt,
          meetingUrl,
        ),
      ),
    ];
    if (record.lineUserId) {
      tasks.push(
        this.lineService.pushMessage(
          record.lineUserId,
          buildInterviewInvitationLineMessage(
            nameKanji,
            interviewScheduledAt,
            meetingUrl,
          ),
        ),
      );
    }
    await this.runNotifications(tasks);
  }

  private async notifyStatusChange(
    record: TeacherApplicationResponseDto,
  ): Promise<void> {
    switch (record.status) {
      case TeacherApplicationStatus.INTERVIEW:
        await this.mailService.sendTeacherInterviewNotification(record.email);
        break;
      case TeacherApplicationStatus.HIRED: {
        const tasks: Promise<unknown>[] = [
          this.mailService.sendTeacherHiredNotification(record.email),
        ];
        if (record.lineUserId) {
          tasks.push(
            this.lineService.pushMessage(
              record.lineUserId,
              buildTeacherHiredLineMessage(),
            ),
          );
        }
        await this.runNotifications(tasks);
        break;
      }
      case TeacherApplicationStatus.REJECTED: {
        const tasks: Promise<unknown>[] = [
          this.mailService.sendTeacherRejectedNotification(record.email),
        ];
        if (record.lineUserId) {
          tasks.push(
            this.lineService.pushMessage(
              record.lineUserId,
              buildTeacherRejectedLineMessage(),
            ),
          );
        }
        await this.runNotifications(tasks);
        break;
      }
      default:
        break;
    }
  }

  private async notifyMeetingUrlRegistered(
    record: TeacherApplicationResponseDto,
  ): Promise<void> {
    if (!record.meetingUrl) {
      return;
    }

    const tasks: Promise<unknown>[] = [
      this.mailService.sendTeacherMeetingUrlNotification(
        record.email,
        record.meetingUrl,
      ),
      this.lineService.pushMessageToGroup(
        buildOperatorMeetingUrlRegisteredMessage(
          record.nameKanji,
          record.meetingUrl,
        ),
      ),
    ];
    if (record.lineUserId) {
      tasks.push(
        this.lineService.pushMessage(
          record.lineUserId,
          buildTeacherMeetingUrlLineMessage(
            record.nameKanji,
            record.meetingUrl,
          ),
        ),
      );
    }
    await this.runNotifications(tasks);
  }

  /** LINE 失敗でメール送信が落ちないよう、通知は独立して実行する */
  private async runNotifications(tasks: Promise<unknown>[]): Promise<void> {
    const results = await Promise.allSettled(tasks);
    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    // 2つ目以降の失敗も残すため、投げる前に失敗をすべてログに出す
    for (const result of rejected) {
      this.logger.error('Failed to send notification', result.reason);
    }
    if (rejected.length > 0) {
      throw rejected[0].reason;
    }
  }
}

/** 履歴書入力 DTO を Prisma の作成/更新データへ変換する */
function toResumeData(
  resume: TeacherResumeInputDto,
): Omit<Prisma.TeacherResumeCreateInput, 'application'> {
  const toEntries = (
    entries?: { yearMonth: string; description: string }[],
  ): Prisma.InputJsonValue | typeof Prisma.DbNull =>
    entries?.map((e) => ({
      yearMonth: e.yearMonth,
      description: e.description,
    })) ?? Prisma.DbNull;

  return {
    photoUrl: resume.photoUrl ?? null,
    birthDate: resume.birthDate ?? null,
    gender: resume.gender ?? null,
    phoneNumber: resume.phoneNumber ?? null,
    postalCode: resume.postalCode ?? null,
    address: resume.address ?? null,
    nearestStation: resume.nearestStation ?? null,
    education: toEntries(resume.education),
    workHistory: toEntries(resume.workHistory),
    qualifications: toEntries(resume.qualifications),
    motivation: resume.motivation ?? null,
    selfPromotion: resume.selfPromotion ?? null,
    hobbies: resume.hobbies ?? null,
    requests: resume.requests ?? null,
  };
}

/** Json 列に保存された学歴/職歴/資格をレスポンス型へ変換する */
function toHistoryEntries(
  value: Prisma.JsonValue | null,
): TeacherResumeResponseDto['education'] {
  if (!Array.isArray(value)) {
    return null;
  }
  const entries = value.flatMap((entry) => {
    if (
      typeof entry !== 'object' ||
      entry === null ||
      Array.isArray(entry) ||
      typeof entry.yearMonth !== 'string' ||
      typeof entry.description !== 'string'
    ) {
      return [];
    }
    return [{ yearMonth: entry.yearMonth, description: entry.description }];
  });
  return entries;
}

/** Prisma のレコードをレスポンス DTO へ変換する */
function toResponse(
  record: TeacherApplicationWithResume,
): TeacherApplicationResponseDto {
  const { resume, ...rest } = record;
  return {
    ...rest,
    resume: resume
      ? {
          photoUrl: resume.photoUrl,
          birthDate: resume.birthDate,
          gender: resume.gender,
          phoneNumber: resume.phoneNumber,
          postalCode: resume.postalCode,
          address: resume.address,
          nearestStation: resume.nearestStation,
          education: toHistoryEntries(resume.education),
          workHistory: toHistoryEntries(resume.workHistory),
          qualifications: toHistoryEntries(resume.qualifications),
          motivation: resume.motivation,
          selfPromotion: resume.selfPromotion,
          hobbies: resume.hobbies,
          requests: resume.requests,
        }
      : null,
  };
}
