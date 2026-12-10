import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TeacherApplicationStatus } from '@prisma/client';
import { GoogleMeetService } from '../google/google-meet.service';
import { LineService } from '../line/line.service';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { TeachersService } from './teachers.service';

describe('TeachersService', () => {
  let service: TeachersService;

  const mockTeacher = {
    id: 'teacher-uuid-1',
    email: 'yamada@example.com',
    nameKanji: '山田 太郎',
    nameKatakana: 'ヤマダ タロウ',
    age: 25,
    workLocation: '東京都',
    resumeUrl: 'https://drive.google.com/file/d/abc',
    questions: null,
    status: TeacherApplicationStatus.PENDING,
    lineDisplayName: null,
    lineUserId: null,
    meetingUrl: null,
    meetingEventId: null,
    interviewCandidateDates: [] as string[],
    interviewScheduledAt: null,
    submittedAt: new Date('2026-06-01T10:00:00.000Z'),
    updatedAt: new Date('2026-06-01T10:00:00.000Z'),
    resume: null,
  };

  const prismaMock = {
    teacherApplication: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const lineServiceMock = {
    pushMessageToGroup: jest.fn().mockResolvedValue(undefined),
    pushMessage: jest.fn().mockResolvedValue(undefined),
  };

  const mailServiceMock = {
    sendTeacherApplicationConfirmation: jest.fn().mockResolvedValue(undefined),
    sendTeacherInterviewNotification: jest.fn().mockResolvedValue(undefined),
    sendTeacherMeetingUrlNotification: jest.fn().mockResolvedValue(undefined),
    sendTeacherHiredNotification: jest.fn().mockResolvedValue(undefined),
    sendTeacherRejectedNotification: jest.fn().mockResolvedValue(undefined),
    sendTeacherInterviewInvitation: jest.fn().mockResolvedValue(undefined),
  };

  const googleMeetServiceMock = {
    isConfigured: jest.fn().mockReturnValue(true),
    createOrUpdateMeeting: jest.fn(),
  };

  /**
   * 通知の失敗を試すテスト用。mockRejectedValueOnce が呼ばれないまま残ると
   * 次のテストに持ち越されるので、テストごとに通知のモックを成功の状態へ戻す。
   */
  const restoreNotificationMocks = () => {
    for (const mock of [
      lineServiceMock.pushMessage,
      lineServiceMock.pushMessageToGroup,
      mailServiceMock.sendTeacherInterviewInvitation,
      mailServiceMock.sendTeacherMeetingUrlNotification,
    ]) {
      mock.mockReset();
      mock.mockResolvedValue(undefined);
    }
  };

  beforeEach(async () => {
    // SPEC-020（Q-018）：既存のテストの確定面接日時（2026-10-21）が過去にならないよう、
    // 今の時刻を 2026-10-20 に固定する（Date だけを偽の時計にする）
    jest.useFakeTimers({
      now: new Date('2026-10-20T03:00:00.000Z'),
      doNotFake: [
        'nextTick',
        'setImmediate',
        'clearImmediate',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'queueMicrotask',
        'hrtime',
        'performance',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'requestIdleCallback',
        'cancelIdleCallback',
      ],
    });
    jest.clearAllMocks();
    lineServiceMock.pushMessageToGroup.mockResolvedValue(undefined);
    lineServiceMock.pushMessage.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeachersService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: LineService, useValue: lineServiceMock },
        { provide: MailService, useValue: mailServiceMock },
        { provide: GoogleMeetService, useValue: googleMeetServiceMock },
      ],
    }).compile();

    service = module.get<TeachersService>(TeachersService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('応募を作成し運営LINE通知と確認メールを送信する', async () => {
      prismaMock.teacherApplication.create.mockResolvedValue(mockTeacher);

      const dto = {
        email: mockTeacher.email,
        nameKanji: mockTeacher.nameKanji,
        nameKatakana: mockTeacher.nameKatakana,
        age: mockTeacher.age,
        workLocation: mockTeacher.workLocation,
        resumeUrl: mockTeacher.resumeUrl,
      };

      const result = await service.create(dto);

      expect(result).toEqual(mockTeacher);
      expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledWith(
        expect.stringContaining('山田 太郎'),
      );
      expect(
        mailServiceMock.sendTeacherApplicationConfirmation,
      ).toHaveBeenCalledWith('yamada@example.com', 'teacher-uuid-1');
    });

    it('運営LINEが失敗しても確認メールは送信する', async () => {
      prismaMock.teacherApplication.create.mockResolvedValue(mockTeacher);
      lineServiceMock.pushMessageToGroup.mockRejectedValue(
        new Error('LINE push message failed: 400'),
      );

      const result = await service.create({
        email: mockTeacher.email,
        nameKanji: mockTeacher.nameKanji,
        nameKatakana: mockTeacher.nameKatakana,
        age: mockTeacher.age,
        workLocation: mockTeacher.workLocation,
        resumeUrl: mockTeacher.resumeUrl,
      });

      expect(result).toEqual(mockTeacher);
      expect(
        mailServiceMock.sendTeacherApplicationConfirmation,
      ).toHaveBeenCalledWith('yamada@example.com', 'teacher-uuid-1');
    });

    it('履歴書付きの応募を作成できる', async () => {
      const resumeInput = {
        photoUrl:
          'https://xxxx.supabase.co/storage/v1/object/public/teacher-photos/photos/abc.jpg',
        birthDate: '2000-04-01',
        phoneNumber: '090-1234-5678',
        address: '東京都渋谷区渋谷1-2-3',
        education: [{ yearMonth: '2019-04', description: '○○大学 入学' }],
        motivation: '子どもに教えることが好きだからです',
      };
      const mockResumeRecord = {
        id: 'resume-uuid-1',
        applicationId: mockTeacher.id,
        photoUrl: resumeInput.photoUrl,
        birthDate: resumeInput.birthDate,
        gender: null,
        phoneNumber: resumeInput.phoneNumber,
        postalCode: null,
        address: resumeInput.address,
        nearestStation: null,
        education: resumeInput.education,
        workHistory: null,
        qualifications: null,
        motivation: resumeInput.motivation,
        selfPromotion: null,
        hobbies: null,
        requests: null,
        createdAt: new Date('2026-06-01T10:00:00.000Z'),
        updatedAt: new Date('2026-06-01T10:00:00.000Z'),
      };
      prismaMock.teacherApplication.create.mockResolvedValue({
        ...mockTeacher,
        resumeUrl: null,
        resume: mockResumeRecord,
      });

      const result = await service.create({
        email: mockTeacher.email,
        nameKanji: mockTeacher.nameKanji,
        nameKatakana: mockTeacher.nameKatakana,
        age: mockTeacher.age,
        workLocation: mockTeacher.workLocation,
        resume: resumeInput,
      });

      const createArgs = (
        prismaMock.teacherApplication.create.mock.calls[0] as [
          {
            data: { resume?: { create: Record<string, unknown> } };
            include: { resume: boolean };
          },
        ]
      )[0];
      expect(createArgs.include).toEqual({ resume: true });
      expect(createArgs.data.resume?.create).toMatchObject({
        photoUrl: resumeInput.photoUrl,
        birthDate: resumeInput.birthDate,
        education: resumeInput.education,
      });
      expect(result.resume).toEqual(
        expect.objectContaining({
          photoUrl: resumeInput.photoUrl,
          birthDate: resumeInput.birthDate,
          motivation: resumeInput.motivation,
        }),
      );
      expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledWith(
        expect.stringContaining('フォーム入力'),
      );
    });

    it('表示期間内の面接候補日を保存する', async () => {
      prismaMock.teacherApplication.create.mockResolvedValue({
        ...mockTeacher,
        interviewCandidateDates: ['2026-10-19', '2026-10-21'],
      });

      await service.create(
        {
          email: mockTeacher.email,
          nameKanji: mockTeacher.nameKanji,
          nameKatakana: mockTeacher.nameKatakana,
          age: mockTeacher.age,
          workLocation: mockTeacher.workLocation,
          resumeUrl: mockTeacher.resumeUrl,
          interviewCandidateDates: ['2026-10-21', '2026-10-19'],
        },
        new Date('2026-10-04T03:00:00.000Z'),
      );

      const createCalls = prismaMock.teacherApplication.create.mock
        .calls as unknown as Array<
        [{ data: { interviewCandidateDates: string[] } }]
      >;
      expect(createCalls[0][0].data.interviewCandidateDates).toEqual([
        '2026-10-19',
        '2026-10-21',
      ]);
      expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledWith(
        expect.stringContaining('2026-10-19, 2026-10-21'),
      );
    });

    it('表示期間外の面接候補日は拒否する', async () => {
      await expect(
        service.create(
          {
            email: mockTeacher.email,
            nameKanji: mockTeacher.nameKanji,
            nameKatakana: mockTeacher.nameKatakana,
            age: mockTeacher.age,
            workLocation: mockTeacher.workLocation,
            resumeUrl: mockTeacher.resumeUrl,
            interviewCandidateDates: ['2026-10-12'],
          },
          new Date('2026-10-04T03:00:00.000Z'),
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.teacherApplication.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('応募一覧を取得する', async () => {
      prismaMock.teacherApplication.findMany.mockResolvedValue([mockTeacher]);
      const result = await service.findAll();
      expect(result).toEqual([mockTeacher]);
    });
  });

  describe('updateStatus', () => {
    it('面接ステータス更新時に面接案内メールを送信する', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);
      const interviewRecord = {
        ...mockTeacher,
        status: TeacherApplicationStatus.INTERVIEW,
      };
      prismaMock.teacherApplication.update.mockResolvedValue(interviewRecord);

      await service.updateStatus('teacher-uuid-1', {
        status: TeacherApplicationStatus.INTERVIEW,
      });

      expect(
        mailServiceMock.sendTeacherInterviewNotification,
      ).toHaveBeenCalledWith('yamada@example.com');
    });

    it('採用時にメールとLINE個別通知を送信する', async () => {
      const hiredTeacher = {
        ...mockTeacher,
        status: TeacherApplicationStatus.HIRED,
        lineUserId: 'U123',
      };
      prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);
      prismaMock.teacherApplication.update.mockResolvedValue(hiredTeacher);

      await service.updateStatus('teacher-uuid-1', {
        status: TeacherApplicationStatus.HIRED,
      });

      expect(mailServiceMock.sendTeacherHiredNotification).toHaveBeenCalledWith(
        'yamada@example.com',
      );
      expect(lineServiceMock.pushMessage).toHaveBeenCalledWith(
        'U123',
        expect.any(String),
      );
    });

    it('採用のLINEが失敗してもメールは送信する', async () => {
      const hiredTeacher = {
        ...mockTeacher,
        status: TeacherApplicationStatus.HIRED,
        lineUserId: 'U123',
      };
      prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);
      prismaMock.teacherApplication.update.mockResolvedValue(hiredTeacher);
      lineServiceMock.pushMessage.mockRejectedValue(
        new Error('LINE push message failed: 400'),
      );

      await service.updateStatus('teacher-uuid-1', {
        status: TeacherApplicationStatus.HIRED,
      });

      expect(mailServiceMock.sendTeacherHiredNotification).toHaveBeenCalledWith(
        'yamada@example.com',
      );
    });

    it('不採用時にメールとLINE個別通知を送信する', async () => {
      const rejectedTeacher = {
        ...mockTeacher,
        status: TeacherApplicationStatus.REJECTED,
        lineUserId: 'U123',
      };
      prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);
      prismaMock.teacherApplication.update.mockResolvedValue(rejectedTeacher);

      await service.updateStatus('teacher-uuid-1', {
        status: TeacherApplicationStatus.REJECTED,
      });

      expect(
        mailServiceMock.sendTeacherRejectedNotification,
      ).toHaveBeenCalledWith('yamada@example.com');
      expect(lineServiceMock.pushMessage).toHaveBeenCalledWith(
        'U123',
        expect.any(String),
      );
    });

    it('存在しないIDの場合はNotFoundException', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(null);
      await expect(
        service.updateStatus('missing', {
          status: TeacherApplicationStatus.HIRED,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateMeetingUrl', () => {
    const meetingUrl = 'https://meet.google.com/abc-defg-hij';

    it('meetingUrlを保存しメールと運営LINEを送信する', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);
      prismaMock.teacherApplication.update.mockResolvedValue({
        ...mockTeacher,
        meetingUrl,
      });

      const result = await service.updateMeetingUrl('teacher-uuid-1', {
        meetingUrl,
      });

      expect(result.meetingUrl).toBe(meetingUrl);
      expect(
        mailServiceMock.sendTeacherMeetingUrlNotification,
      ).toHaveBeenCalledWith('yamada@example.com', meetingUrl);
      expect(lineServiceMock.pushMessage).not.toHaveBeenCalled();
      expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledWith(
        expect.stringContaining('面接URL登録'),
      );
    });

    it('LINE連携済みの場合は応募者へもLINE通知する', async () => {
      const linkedTeacher = {
        ...mockTeacher,
        lineUserId: 'U123',
      };
      prismaMock.teacherApplication.findUnique.mockResolvedValue(linkedTeacher);
      prismaMock.teacherApplication.update.mockResolvedValue({
        ...linkedTeacher,
        meetingUrl,
      });

      await service.updateMeetingUrl('teacher-uuid-1', { meetingUrl });

      expect(lineServiceMock.pushMessage).toHaveBeenCalledWith(
        'U123',
        expect.stringContaining(meetingUrl),
      );
    });

    it('存在しないIDの場合はNotFoundException', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(null);
      await expect(
        service.updateMeetingUrl('missing', { meetingUrl }),
      ).rejects.toThrow(NotFoundException);
    });

    describe('確定面接日時がある応募に手入力した場合（SPEC-004）', () => {
      const scheduledAt = new Date('2026-10-21T05:00:00.000Z'); // 2026-10-21(水) 14:00 JST
      const scheduled = {
        ...mockTeacher,
        interviewScheduledAt: scheduledAt,
        lineUserId: 'U-teacher',
      };

      beforeEach(() => {
        prismaMock.teacherApplication.findUnique.mockResolvedValue(scheduled);
        prismaMock.teacherApplication.update.mockResolvedValue({
          ...scheduled,
          meetingUrl,
        });
      });

      afterEach(restoreNotificationMocks);

      it('応募者へ日時とURLのメールを送る', async () => {
        await service.updateMeetingUrl('teacher-uuid-1', { meetingUrl });

        expect(
          mailServiceMock.sendTeacherInterviewInvitation,
        ).toHaveBeenCalledWith(
          'yamada@example.com',
          '山田 太郎',
          scheduledAt,
          meetingUrl,
        );
      });

      it('URLだけのメールは送らない', async () => {
        await service.updateMeetingUrl('teacher-uuid-1', { meetingUrl });

        expect(
          mailServiceMock.sendTeacherMeetingUrlNotification,
        ).not.toHaveBeenCalled();
      });

      it('LINE連携済みなら応募者へ日時とURLをLINEで送る', async () => {
        await service.updateMeetingUrl('teacher-uuid-1', { meetingUrl });

        expect(lineServiceMock.pushMessage).toHaveBeenCalledTimes(1);
        const [userId, text] = lineServiceMock.pushMessage.mock.calls[0] as [
          string,
          string,
        ];
        expect(userId).toBe('U-teacher');
        expect(text).toContain('2026年10月21日(水) 14:00');
        expect(text).toContain(meetingUrl);
      });

      it('運営グループLINEへ「面接URL発行」の通知を送る', async () => {
        await service.updateMeetingUrl('teacher-uuid-1', { meetingUrl });

        expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledTimes(1);
        const [text] = lineServiceMock.pushMessageToGroup.mock.calls[0] as [
          string,
        ];
        expect(text).toContain('【面接URL発行】');
        expect(text).toContain('2026年10月21日(水) 14:00');
        expect(text).toContain(meetingUrl);
      });

      it('保存するのは meetingUrl だけで、meetingEventId は変えない', async () => {
        await service.updateMeetingUrl('teacher-uuid-1', { meetingUrl });

        expect(prismaMock.teacherApplication.update).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { id: 'teacher-uuid-1' },
            data: { meetingUrl },
          }),
        );
      });

      it.each([
        ['応募者へのLINE', 'pushMessage'],
        ['メール', 'sendTeacherInterviewInvitation'],
        ['運営グループLINE', 'pushMessageToGroup'],
      ] as const)(
        '%sが失敗しても、ほかの通知も送られ、結果は返る（SPEC-006）',
        async (_label, failing) => {
          const mocks = {
            pushMessage: lineServiceMock.pushMessage,
            pushMessageToGroup: lineServiceMock.pushMessageToGroup,
            sendTeacherInterviewInvitation:
              mailServiceMock.sendTeacherInterviewInvitation,
          };
          mocks[failing].mockRejectedValueOnce(new Error('send failed'));

          await expect(
            service.updateMeetingUrl('teacher-uuid-1', { meetingUrl }),
          ).resolves.toMatchObject({ meetingUrl });

          // 失敗させた通知も含め、3つとも1回ずつ試みられている（1つの失敗で残りを止めない）
          for (const [name, mock] of Object.entries(mocks)) {
            expect({ name, called: mock.mock.calls.length }).toEqual({
              name,
              called: 1,
            });
          }
        },
      );
    });

    describe('確定面接日時がない応募に手入力した場合（SPEC-005）', () => {
      afterEach(restoreNotificationMocks);

      it('日時つきの案内メールは送らない', async () => {
        prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);
        prismaMock.teacherApplication.update.mockResolvedValue({
          ...mockTeacher,
          meetingUrl,
        });

        await service.updateMeetingUrl('teacher-uuid-1', { meetingUrl });

        expect(
          mailServiceMock.sendTeacherInterviewInvitation,
        ).not.toHaveBeenCalled();
      });

      it.each([
        ['応募者へのLINE', 'pushMessage'],
        ['メール', 'sendTeacherMeetingUrlNotification'],
        ['運営グループLINE', 'pushMessageToGroup'],
      ] as const)(
        '%sが失敗しても、ほかの通知も送られ、結果は返る（SPEC-006）',
        async (_label, failing) => {
          const linked = { ...mockTeacher, lineUserId: 'U-teacher' };
          prismaMock.teacherApplication.findUnique.mockResolvedValue(linked);
          prismaMock.teacherApplication.update.mockResolvedValue({
            ...linked,
            meetingUrl,
          });
          const mocks = {
            pushMessage: lineServiceMock.pushMessage,
            pushMessageToGroup: lineServiceMock.pushMessageToGroup,
            sendTeacherMeetingUrlNotification:
              mailServiceMock.sendTeacherMeetingUrlNotification,
          };
          mocks[failing].mockRejectedValueOnce(new Error('send failed'));

          await expect(
            service.updateMeetingUrl('teacher-uuid-1', { meetingUrl }),
          ).resolves.toMatchObject({ meetingUrl });

          // 失敗させた通知も含め、3つとも1回ずつ試みられている（1つの失敗で残りを止めない）
          for (const [name, mock] of Object.entries(mocks)) {
            expect({ name, called: mock.mock.calls.length }).toEqual({
              name,
              called: 1,
            });
          }
        },
      );
    });
  });

  describe('update', () => {
    it('基本情報を更新する', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);
      prismaMock.teacherApplication.update.mockResolvedValue({
        ...mockTeacher,
        nameKanji: '山田 次郎',
      });

      const result = await service.update('teacher-uuid-1', {
        nameKanji: '山田 次郎',
        nameKatakana: 'ヤマダ ジロウ',
        age: 26,
        workLocation: '大阪府',
        resumeUrl: 'https://drive.google.com/file/d/xyz',
      });

      expect(result.nameKanji).toBe('山田 次郎');
    });
  });

  describe('remove', () => {
    it('応募データを削除する', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);
      prismaMock.teacherApplication.delete.mockResolvedValue(mockTeacher);

      await service.remove('teacher-uuid-1');

      expect(prismaMock.teacherApplication.delete).toHaveBeenCalledWith({
        where: { id: 'teacher-uuid-1' },
      });
    });
  });

  describe('findWeeklyInterviews', () => {
    it('指定日を含む週の選考中応募者を候補日順に返す', async () => {
      prismaMock.teacherApplication.findMany.mockResolvedValue([
        {
          ...mockTeacher,
          id: 'b',
          nameKanji: '佐藤 花子',
          interviewCandidateDates: ['2026-10-23'],
        },
        {
          ...mockTeacher,
          id: 'a',
          interviewCandidateDates: ['2026-10-12', '2026-10-20'],
        },
      ]);

      const result = await service.findWeeklyInterviews('2026-10-22');

      expect(result.weekStart).toBe('2026-10-19');
      expect(result.weekEnd).toBe('2026-10-25');
      expect(result.applications.map((a) => a.id)).toEqual(['a', 'b']);
      expect(result.applications[0].earliestCandidateDate).toBe('2026-10-20');
    });

    it('week の形式が不正なら BadRequestException', async () => {
      await expect(service.findWeeklyInterviews('2026/10/22')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('issueMeeting', () => {
    const scheduledAt = new Date('2026-10-21T05:00:00.000Z');
    const scheduled = {
      ...mockTeacher,
      interviewScheduledAt: scheduledAt,
      lineUserId: 'U-teacher',
    };

    it('Google Meet の URL を発行して保存し、応募者と運営へ通知する', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(scheduled);
      googleMeetServiceMock.createOrUpdateMeeting.mockResolvedValue({
        eventId: 'event-1',
        meetingUrl: 'https://meet.google.com/abc-defg-hij',
      });
      prismaMock.teacherApplication.update.mockImplementation(
        ({ data }: { data: object }) =>
          Promise.resolve({ ...scheduled, ...data }),
      );

      const result = await service.issueMeeting(scheduled.id, {});

      expect(googleMeetServiceMock.createOrUpdateMeeting).toHaveBeenCalledWith(
        expect.objectContaining({
          eventId: null,
          start: scheduledAt,
          attendeeEmail: 'yamada@example.com',
        }),
      );
      expect(prismaMock.teacherApplication.update).toHaveBeenCalledWith({
        where: { id: scheduled.id },
        data: {
          meetingUrl: 'https://meet.google.com/abc-defg-hij',
          meetingEventId: 'event-1',
        },
      });
      expect(result.meetingUrl).toBe('https://meet.google.com/abc-defg-hij');
      expect(
        mailServiceMock.sendTeacherInterviewInvitation,
      ).toHaveBeenCalledWith(
        'yamada@example.com',
        '山田 太郎',
        scheduledAt,
        'https://meet.google.com/abc-defg-hij',
      );
      expect(lineServiceMock.pushMessage).toHaveBeenCalledWith(
        'U-teacher',
        expect.stringContaining('2026年10月21日(水) 14:00'),
      );
      expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledWith(
        expect.stringContaining('【面接URL発行】'),
      );
    });

    it('手動URLを指定した場合は Google を使わずに登録して通知する', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(scheduled);
      prismaMock.teacherApplication.update.mockImplementation(
        ({ data }: { data: object }) =>
          Promise.resolve({ ...scheduled, ...data }),
      );

      await service.issueMeeting(scheduled.id, {
        meetingUrl: 'https://meet.google.com/manual-url',
      });

      expect(
        googleMeetServiceMock.createOrUpdateMeeting,
      ).not.toHaveBeenCalled();
      expect(mailServiceMock.sendTeacherInterviewInvitation).toHaveBeenCalled();
    });

    it('notify=false なら通知しない', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(scheduled);
      prismaMock.teacherApplication.update.mockImplementation(
        ({ data }: { data: object }) =>
          Promise.resolve({ ...scheduled, ...data }),
      );

      await service.issueMeeting(scheduled.id, {
        meetingUrl: 'https://meet.google.com/manual-url',
        notify: false,
      });

      expect(
        mailServiceMock.sendTeacherInterviewInvitation,
      ).not.toHaveBeenCalled();
      expect(lineServiceMock.pushMessageToGroup).not.toHaveBeenCalled();
    });

    it('確定面接日時が未設定なら BadRequestException', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);

      await expect(service.issueMeeting(mockTeacher.id, {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it('Google 連携が未設定で URL 指定もなければ BadRequestException', async () => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(scheduled);
      googleMeetServiceMock.isConfigured.mockReturnValueOnce(false);

      await expect(service.issueMeeting(scheduled.id, {})).rejects.toThrow(
        'Google Meet 連携が未設定です',
      );
    });

    describe('通知の失敗の扱い（SPEC-006）', () => {
      afterEach(restoreNotificationMocks);

      it.each([
        ['応募者へのLINE', 'pushMessage'],
        ['メール', 'sendTeacherInterviewInvitation'],
        ['運営グループLINE', 'pushMessageToGroup'],
      ] as const)(
        '%sが失敗しても、ほかの通知も送られ、結果は返る（SPEC-006）',
        async (_label, failing) => {
          prismaMock.teacherApplication.findUnique.mockResolvedValue(scheduled);
          prismaMock.teacherApplication.update.mockImplementation(
            ({ data }: { data: object }) =>
              Promise.resolve({ ...scheduled, ...data }),
          );
          const mocks = {
            pushMessage: lineServiceMock.pushMessage,
            pushMessageToGroup: lineServiceMock.pushMessageToGroup,
            sendTeacherInterviewInvitation:
              mailServiceMock.sendTeacherInterviewInvitation,
          };
          mocks[failing].mockRejectedValueOnce(new Error('send failed'));

          await expect(
            service.issueMeeting(scheduled.id, {
              meetingUrl: 'https://meet.google.com/manual-url',
            }),
          ).resolves.toMatchObject({
            meetingUrl: 'https://meet.google.com/manual-url',
          });

          // 失敗させた通知も含め、3つとも1回ずつ試みられている（1つの失敗で残りを止めない）
          for (const [name, mock] of Object.entries(mocks)) {
            expect({ name, called: mock.mock.calls.length }).toEqual({
              name,
              called: 1,
            });
          }
        },
      );
    });
  });

  describe('応募者がLINE未連携の場合の面接の案内（SPEC-004）', () => {
    const scheduledAt = new Date('2026-10-21T05:00:00.000Z'); // 2026-10-21(水) 14:00 JST
    const meetingUrl = 'https://meet.google.com/abc-defg-hij';
    const scheduledNoLine = {
      ...mockTeacher,
      interviewScheduledAt: scheduledAt,
      lineUserId: null,
    };

    beforeEach(() => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(
        scheduledNoLine,
      );
      prismaMock.teacherApplication.update.mockImplementation(
        ({ data }: { data: object }) =>
          Promise.resolve({ ...scheduledNoLine, ...data }),
      );
    });

    afterEach(restoreNotificationMocks);

    it('手入力した場合、応募者へのLINEは送らず、日時とURLのメールと運営グループLINEは送る', async () => {
      await service.updateMeetingUrl('teacher-uuid-1', { meetingUrl });

      expect(lineServiceMock.pushMessage).not.toHaveBeenCalled();
      expect(
        mailServiceMock.sendTeacherInterviewInvitation,
      ).toHaveBeenCalledWith(
        'yamada@example.com',
        '山田 太郎',
        scheduledAt,
        meetingUrl,
      );
      expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledTimes(1);
    });

    it('面接URLを発行した場合、応募者へのLINEは送らず、日時とURLのメールと運営グループLINEは送る', async () => {
      await service.issueMeeting('teacher-uuid-1', { meetingUrl });

      expect(lineServiceMock.pushMessage).not.toHaveBeenCalled();
      expect(
        mailServiceMock.sendTeacherInterviewInvitation,
      ).toHaveBeenCalledWith(
        'yamada@example.com',
        '山田 太郎',
        scheduledAt,
        meetingUrl,
      );
      expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledTimes(1);
    });
  });

  describe('update：面接日程と履歴書の保存（SPEC-001・002）', () => {
    const baseDto = {
      nameKanji: '山田 次郎',
      nameKatakana: 'ヤマダ ジロウ',
      age: 26,
      workLocation: '大阪府',
    };

    /** update に渡った data を取り出す */
    const savedData = (): Record<string, unknown> =>
      (
        prismaMock.teacherApplication.update.mock.calls[0] as [
          { data: Record<string, unknown> },
        ]
      )[0].data;

    beforeEach(() => {
      prismaMock.teacherApplication.findUnique.mockResolvedValue(mockTeacher);
      prismaMock.teacherApplication.update.mockResolvedValue(mockTeacher);
    });

    it('確定面接日時を渡した場合、その日時を保存する', async () => {
      await service.update('teacher-uuid-1', {
        ...baseDto,
        interviewScheduledAt: '2026-10-21T05:00:00.000Z',
      });

      expect(savedData().interviewScheduledAt).toEqual(
        new Date('2026-10-21T05:00:00.000Z'),
      );
    });

    it('確定面接日時に null を渡した場合、確定面接日時を空に戻す', async () => {
      await service.update('teacher-uuid-1', {
        ...baseDto,
        interviewScheduledAt: null,
      });

      expect(savedData()).toHaveProperty('interviewScheduledAt', null);
    });

    it('確定面接日時を渡さなかった場合、確定面接日時は変えない', async () => {
      await service.update('teacher-uuid-1', baseDto);

      expect(savedData()).not.toHaveProperty('interviewScheduledAt');
    });

    it('面接候補日を渡した場合、その日付を保存する', async () => {
      await service.update('teacher-uuid-1', {
        ...baseDto,
        interviewCandidateDates: ['2026-10-19', '2026-10-21'],
      });

      expect(savedData().interviewCandidateDates).toEqual([
        '2026-10-19',
        '2026-10-21',
      ]);
    });

    it('面接候補日を渡さなかった場合、面接候補日は変えない', async () => {
      await service.update('teacher-uuid-1', baseDto);

      expect(savedData()).not.toHaveProperty('interviewCandidateDates');
    });

    it('面接候補日に存在しない日付が含まれる場合、BadRequestException で保存しない', async () => {
      await expect(
        service.update('teacher-uuid-1', {
          ...baseDto,
          interviewCandidateDates: ['2026-10-19', '2026-02-30'],
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prismaMock.teacherApplication.update).not.toHaveBeenCalled();
    });

    it('履歴書と面接日程を一緒に渡した場合、履歴書も面接日程もあわせて保存する', async () => {
      await service.update('teacher-uuid-1', {
        ...baseDto,
        resume: {
          birthDate: '2000-04-01',
          education: [{ yearMonth: '2019-04', description: '○○大学 入学' }],
        },
        interviewCandidateDates: ['2026-10-19'],
        interviewScheduledAt: '2026-10-21T05:00:00.000Z',
      });

      const data = savedData();
      expect(data.resume).toMatchObject({
        upsert: {
          create: {
            birthDate: '2000-04-01',
            education: [{ yearMonth: '2019-04', description: '○○大学 入学' }],
          },
          update: {
            birthDate: '2000-04-01',
            education: [{ yearMonth: '2019-04', description: '○○大学 入学' }],
          },
        },
      });
      expect(data.interviewCandidateDates).toEqual(['2026-10-19']);
      expect(data.interviewScheduledAt).toEqual(
        new Date('2026-10-21T05:00:00.000Z'),
      );
      // 基本情報も一緒に保存される（履歴書・日程の取り出しで落ちない）
      expect(data).toMatchObject({ nameKanji: '山田 次郎', age: 26 });
    });
  });

  describe('通知が2つ以上失敗した場合（SPEC-006、原則5：失敗を握りつぶさない）', () => {
    const scheduledAt = new Date('2026-10-21T05:00:00.000Z');
    const meetingUrl = 'https://meet.google.com/abc-defg-hij';
    const scheduled = {
      ...mockTeacher,
      interviewScheduledAt: scheduledAt,
      lineUserId: 'U-teacher',
    };
    let errorSpy: jest.SpyInstance;

    /** logger.error に渡された値をすべて並べる */
    const loggedValues = (): unknown[] => errorSpy.mock.calls.flat();

    beforeEach(() => {
      errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
      prismaMock.teacherApplication.findUnique.mockResolvedValue(scheduled);
      prismaMock.teacherApplication.update.mockImplementation(
        ({ data }: { data: object }) =>
          Promise.resolve({ ...scheduled, ...data }),
      );
    });

    afterEach(() => {
      errorSpy.mockRestore();
      restoreNotificationMocks();
    });

    it('手入力で運営グループLINEと応募者LINEが失敗した場合、両方の失敗をログに残し、結果は返り、メールも送られる', async () => {
      const groupError = new Error('group failed');
      const lineError = new Error('applicant line failed');
      lineServiceMock.pushMessageToGroup.mockRejectedValueOnce(groupError);
      lineServiceMock.pushMessage.mockRejectedValueOnce(lineError);

      await expect(
        service.updateMeetingUrl('teacher-uuid-1', { meetingUrl }),
      ).resolves.toMatchObject({ meetingUrl });

      expect(loggedValues()).toContain(groupError);
      expect(loggedValues()).toContain(lineError);
      expect(
        mailServiceMock.sendTeacherInterviewInvitation,
      ).toHaveBeenCalledTimes(1);
    });

    it('面接URLの発行でメールと応募者LINEが失敗した場合、両方の失敗をログに残し、結果は返り、運営グループLINEも送られる', async () => {
      const mailError = new Error('mail failed');
      const lineError = new Error('applicant line failed');
      mailServiceMock.sendTeacherInterviewInvitation.mockRejectedValueOnce(
        mailError,
      );
      lineServiceMock.pushMessage.mockRejectedValueOnce(lineError);

      await expect(
        service.issueMeeting('teacher-uuid-1', { meetingUrl }),
      ).resolves.toMatchObject({ meetingUrl });

      expect(loggedValues()).toContain(mailError);
      expect(loggedValues()).toContain(lineError);
      expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledTimes(1);
    });

    it('応募の作成で運営グループLINEと確認メールが両方失敗した場合、両方の失敗をログに残し、応募は作成される', async () => {
      const groupError = new Error('group failed');
      const mailError = new Error('mail failed');
      prismaMock.teacherApplication.create.mockResolvedValue(mockTeacher);
      lineServiceMock.pushMessageToGroup.mockRejectedValueOnce(groupError);
      mailServiceMock.sendTeacherApplicationConfirmation.mockRejectedValueOnce(
        mailError,
      );

      await expect(
        service.create({
          email: mockTeacher.email,
          nameKanji: mockTeacher.nameKanji,
          nameKatakana: mockTeacher.nameKatakana,
          age: mockTeacher.age,
          workLocation: mockTeacher.workLocation,
          resumeUrl: mockTeacher.resumeUrl,
        }),
      ).resolves.toEqual(mockTeacher);

      expect(loggedValues()).toContain(groupError);
      expect(loggedValues()).toContain(mailError);
    });

    it('採用の通知でメールと応募者LINEが両方失敗した場合、両方の失敗をログに残し、ステータスの更新結果は返る', async () => {
      const mailError = new Error('mail failed');
      const lineError = new Error('applicant line failed');
      prismaMock.teacherApplication.update.mockResolvedValue({
        ...scheduled,
        status: TeacherApplicationStatus.HIRED,
      });
      mailServiceMock.sendTeacherHiredNotification.mockRejectedValueOnce(
        mailError,
      );
      lineServiceMock.pushMessage.mockRejectedValueOnce(lineError);

      await expect(
        service.updateStatus('teacher-uuid-1', {
          status: TeacherApplicationStatus.HIRED,
        }),
      ).resolves.toMatchObject({ status: TeacherApplicationStatus.HIRED });

      expect(loggedValues()).toContain(mailError);
      expect(loggedValues()).toContain(lineError);
    });
  });

  describe('確定面接日時が今より過去の場合の面接の案内（SPEC-020）', () => {
    // 今の時刻は固定する（Date だけを偽の時計にする）。2026-12-09 12:00 JST
    const now = new Date('2026-12-09T03:00:00.000Z');
    const at = (offsetMs: number) => new Date(now.getTime() + offsetMs);
    const DAY = 24 * 60 * 60 * 1000;
    const meetingUrl = 'https://meet.google.com/abc-defg-hij';

    const withScheduledAt = (interviewScheduledAt: Date | null) => ({
      ...mockTeacher,
      interviewScheduledAt,
      lineUserId: 'U-teacher',
    });

    const notificationMocks = {
      applicantLine: lineServiceMock.pushMessage,
      groupLine: lineServiceMock.pushMessageToGroup,
      invitationMail: mailServiceMock.sendTeacherInterviewInvitation,
      meetingUrlMail: mailServiceMock.sendTeacherMeetingUrlNotification,
    };

    /** 通知のモックのうち、1回でも呼ばれたものの名前 */
    const calledNotifications = () =>
      Object.entries(notificationMocks)
        .filter(([, mock]) => mock.mock.calls.length > 0)
        .map(([name]) => name);

    const arrange = (interviewScheduledAt: Date | null) => {
      const record = withScheduledAt(interviewScheduledAt);
      prismaMock.teacherApplication.findUnique.mockResolvedValue(record);
      prismaMock.teacherApplication.update.mockImplementation(
        ({ data }: { data: object }) => Promise.resolve({ ...record, ...data }),
      );
      googleMeetServiceMock.isConfigured.mockReturnValue(true);
      googleMeetServiceMock.createOrUpdateMeeting.mockResolvedValue({
        eventId: 'event-1',
        meetingUrl,
      });
    };

    beforeEach(() => {
      jest.useFakeTimers({
        now,
        doNotFake: [
          'nextTick',
          'setImmediate',
          'clearImmediate',
          'setTimeout',
          'clearTimeout',
          'setInterval',
          'clearInterval',
          'queueMicrotask',
          'hrtime',
          'performance',
          'requestAnimationFrame',
          'cancelAnimationFrame',
          'requestIdleCallback',
          'cancelIdleCallback',
        ],
      });
    });

    afterEach(() => {
      jest.useRealTimers();
      restoreNotificationMocks();
    });

    describe('面接URLを手入力する（PATCH …/meeting-url）', () => {
      it('確定面接日時が今より過去の場合、BadRequestException になる', async () => {
        arrange(at(-DAY));

        await expect(
          service.updateMeetingUrl('teacher-uuid-1', { meetingUrl }),
        ).rejects.toThrow(BadRequestException);
      });

      it('確定面接日時が今より過去の場合、通知を1つも送らない', async () => {
        arrange(at(-DAY));

        await service
          .updateMeetingUrl('teacher-uuid-1', { meetingUrl })
          .catch(() => undefined);

        expect(calledNotifications()).toEqual([]);
      });

      it('確定面接日時が今より過去の場合、面接URLを保存しない', async () => {
        arrange(at(-DAY));

        await service
          .updateMeetingUrl('teacher-uuid-1', { meetingUrl })
          .catch(() => undefined);

        expect(prismaMock.teacherApplication.update).not.toHaveBeenCalled();
      });

      it('確定面接日時が今より1秒前の場合、BadRequestException になる', async () => {
        arrange(at(-1000));

        await expect(
          service.updateMeetingUrl('teacher-uuid-1', { meetingUrl }),
        ).rejects.toThrow(BadRequestException);
      });

      it('確定面接日時が今より1秒先の場合、エラーにならず、日時とURLのメールを送る', async () => {
        arrange(at(1000));

        await expect(
          service.updateMeetingUrl('teacher-uuid-1', { meetingUrl }),
        ).resolves.toMatchObject({ meetingUrl });

        expect(
          mailServiceMock.sendTeacherInterviewInvitation,
        ).toHaveBeenCalledWith(
          'yamada@example.com',
          '山田 太郎',
          at(1000),
          meetingUrl,
        );
      });

      it('確定面接日時がない場合、エラーにならず、URLだけのメールを送る（SPEC-005のまま）', async () => {
        arrange(null);

        await expect(
          service.updateMeetingUrl('teacher-uuid-1', { meetingUrl }),
        ).resolves.toMatchObject({ meetingUrl });

        expect(calledNotifications()).toEqual(
          expect.arrayContaining(['meetingUrlMail']),
        );
        expect(
          mailServiceMock.sendTeacherInterviewInvitation,
        ).not.toHaveBeenCalled();
      });
    });

    describe('面接URLを発行する（POST …/meeting）', () => {
      const dtos = [
        ['URLを手入力する', { meetingUrl }],
        ['Google Meet で発行する', {}],
      ] as const;

      it.each(dtos)(
        '%s場合でも、確定面接日時が今より過去なら BadRequestException になる',
        async (_label, dto) => {
          arrange(at(-DAY));

          await expect(
            service.issueMeeting('teacher-uuid-1', dto),
          ).rejects.toThrow(BadRequestException);
        },
      );

      it.each(dtos)(
        '%s場合でも、確定面接日時が今より過去なら通知を1つも送らない',
        async (_label, dto) => {
          arrange(at(-DAY));

          await service
            .issueMeeting('teacher-uuid-1', dto)
            .catch(() => undefined);

          expect(calledNotifications()).toEqual([]);
        },
      );

      it.each(dtos)(
        '%s場合でも、確定面接日時が今より過去なら面接URLを保存しない',
        async (_label, dto) => {
          arrange(at(-DAY));

          await service
            .issueMeeting('teacher-uuid-1', dto)
            .catch(() => undefined);

          expect(prismaMock.teacherApplication.update).not.toHaveBeenCalled();
        },
      );

      it('Google Meet で発行する場合、確定面接日時が今より過去なら Google の予定を作らない', async () => {
        arrange(at(-DAY));

        await service.issueMeeting('teacher-uuid-1', {}).catch(() => undefined);

        expect(
          googleMeetServiceMock.createOrUpdateMeeting,
        ).not.toHaveBeenCalled();
      });

      it('確定面接日時が今より1秒前の場合、BadRequestException になる', async () => {
        arrange(at(-1000));

        await expect(
          service.issueMeeting('teacher-uuid-1', { meetingUrl }),
        ).rejects.toThrow(BadRequestException);
      });

      it('確定面接日時が今より1秒先の場合、エラーにならず、日時とURLのメールを送る', async () => {
        arrange(at(1000));

        await expect(
          service.issueMeeting('teacher-uuid-1', { meetingUrl }),
        ).resolves.toMatchObject({ meetingUrl });

        expect(
          mailServiceMock.sendTeacherInterviewInvitation,
        ).toHaveBeenCalledWith(
          'yamada@example.com',
          '山田 太郎',
          at(1000),
          meetingUrl,
        );
      });
    });

    describe('ちょうど今の確定面接日時（差が0ミリ秒）は過去としない', () => {
      it('面接URLを手入力する場合、エラーにならず、日時とURLのメールを送る', async () => {
        arrange(at(0));

        await expect(
          service.updateMeetingUrl('teacher-uuid-1', { meetingUrl }),
        ).resolves.toMatchObject({ meetingUrl });

        expect(
          mailServiceMock.sendTeacherInterviewInvitation,
        ).toHaveBeenCalledWith(
          'yamada@example.com',
          '山田 太郎',
          at(0),
          meetingUrl,
        );
      });

      it('面接URLを発行する場合、エラーにならず、日時とURLのメールを送る', async () => {
        arrange(at(0));

        await expect(
          service.issueMeeting('teacher-uuid-1', { meetingUrl }),
        ).resolves.toMatchObject({ meetingUrl });

        expect(
          mailServiceMock.sendTeacherInterviewInvitation,
        ).toHaveBeenCalledWith(
          'yamada@example.com',
          '山田 太郎',
          at(0),
          meetingUrl,
        );
      });
    });

    describe('通知しない登録（POST …/meeting の notify=false）は過去でもエラーにしない', () => {
      const dtos = [
        ['URLを手入力する', { meetingUrl, notify: false }],
        ['Google Meet で発行する', { notify: false }],
      ] as const;

      it.each(dtos)(
        '%s場合、確定面接日時が今より過去でも、エラーにならず面接URLを保存する',
        async (_label, dto) => {
          arrange(at(-DAY));

          await expect(
            service.issueMeeting('teacher-uuid-1', dto),
          ).resolves.toMatchObject({ meetingUrl });

          expect(prismaMock.teacherApplication.update).toHaveBeenCalledWith(
            expect.objectContaining({
              data: expect.objectContaining({ meetingUrl }) as object,
            }),
          );
        },
      );

      it.each(dtos)(
        '%s場合、確定面接日時が今より過去でも、通知を1つも送らない',
        async (_label, dto) => {
          arrange(at(-DAY));

          await service.issueMeeting('teacher-uuid-1', dto);

          expect(calledNotifications()).toEqual([]);
        },
      );
    });
  });
});
