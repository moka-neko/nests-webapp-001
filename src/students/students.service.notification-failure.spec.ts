import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { LineService } from '../line/line.service';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { StudentsService } from './students.service';

/**
 * SPEC-006 と原則5：生徒の応募で通知が2つとも失敗しても、応募は成功し、
 * 失敗はどちらも握りつぶさずログに残る。
 */
describe('StudentsService 通知が両方失敗した場合（SPEC-006）', () => {
  let service: StudentsService;
  let errorSpy: jest.SpyInstance;

  const record = {
    id: 'student-uuid-4',
    email: 'suzuki@example.com',
    name: '鈴木 花子',
    phoneNumber: '090-9876-5432',
    nationality: '日本',
    desiredLessonsPerWeek: 2,
    questions: null,
    submittedAt: new Date('2026-06-01T10:00:00.000Z'),
    updatedAt: new Date('2026-06-01T10:00:00.000Z'),
  };

  const prismaMock = {
    studentApplication: { create: jest.fn() },
  };
  const lineServiceMock = { pushMessageToGroup: jest.fn() };
  const mailServiceMock = { sendStudentApplicationConfirmation: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    prismaMock.studentApplication.create.mockResolvedValue(record);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StudentsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: LineService, useValue: lineServiceMock },
        { provide: MailService, useValue: mailServiceMock },
      ],
    }).compile();

    service = module.get<StudentsService>(StudentsService);
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('運営LINEと確認メールが両方失敗した場合、両方の失敗をログに残し、応募は作成される', async () => {
    const groupError = new Error('group failed');
    const mailError = new Error('mail failed');
    lineServiceMock.pushMessageToGroup.mockRejectedValueOnce(groupError);
    mailServiceMock.sendStudentApplicationConfirmation.mockRejectedValueOnce(
      mailError,
    );

    await expect(
      service.create({
        email: record.email,
        name: record.name,
        phoneNumber: record.phoneNumber,
        nationality: record.nationality,
        desiredLessonsPerWeek: 2,
      }),
    ).resolves.toEqual(record);

    const logged = errorSpy.mock.calls.flat();
    expect(logged).toContain(groupError);
    expect(logged).toContain(mailError);
    // 片方の失敗で、もう片方を止めていない
    expect(lineServiceMock.pushMessageToGroup).toHaveBeenCalledTimes(1);
    expect(
      mailServiceMock.sendStudentApplicationConfirmation,
    ).toHaveBeenCalledTimes(1);
  });
});
