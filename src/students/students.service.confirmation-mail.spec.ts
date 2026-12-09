import { Test, TestingModule } from '@nestjs/testing';
import { LineService } from '../line/line.service';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { StudentsService } from './students.service';

/**
 * SPEC-010: 生徒への確認メールに、応募で入力された受講希望回数を渡す。
 * 既存の students.service.spec.ts（受講希望回数のない書き方）とは別に、
 * 受講希望回数つきの応募で確かめる。
 */
describe('StudentsService 確認メールの受講希望回数（SPEC-010）', () => {
  let service: StudentsService;

  const record = {
    id: 'student-uuid-2',
    email: 'suzuki@example.com',
    name: '鈴木 花子',
    phoneNumber: '090-9876-5432',
    nationality: '日本',
    desiredLessonsPerWeek: 5,
    questions: null,
    submittedAt: new Date('2026-06-01T10:00:00.000Z'),
    updatedAt: new Date('2026-06-01T10:00:00.000Z'),
  };

  const prismaMock = {
    studentApplication: { create: jest.fn() },
  };
  const lineServiceMock = {
    pushMessageToGroup: jest.fn().mockResolvedValue(undefined),
  };
  const mailServiceMock = {
    sendStudentApplicationConfirmation: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    lineServiceMock.pushMessageToGroup.mockResolvedValue(undefined);
    mailServiceMock.sendStudentApplicationConfirmation.mockResolvedValue(
      undefined,
    );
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

  const dto = {
    email: record.email,
    name: record.name,
    phoneNumber: record.phoneNumber,
    nationality: record.nationality,
    desiredLessonsPerWeek: 5,
  };

  it('応募を作成した場合、確認メールをメールアドレスと受講希望回数で送る', async () => {
    await service.create(dto);

    expect(
      mailServiceMock.sendStudentApplicationConfirmation,
    ).toHaveBeenCalledWith('suzuki@example.com', 5);
  });

  it('運営LINEが失敗した場合も、確認メールは受講希望回数つきで送る', async () => {
    lineServiceMock.pushMessageToGroup.mockRejectedValueOnce(
      new Error('LINE push message failed: 400'),
    );

    await service.create(dto);

    expect(
      mailServiceMock.sendStudentApplicationConfirmation,
    ).toHaveBeenCalledWith('suzuki@example.com', 5);
  });
});
