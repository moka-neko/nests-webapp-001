import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { LineService } from '../line/line.service';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { StudentsService } from './students.service';

/**
 * SPEC-009：今までの応募は受講希望回数が空のまま。管理画面の更新（API #11）で、あとから入れられる。
 * 既存の students.service.spec.ts（受講希望回数を含まない更新）とは別に確かめる。
 */
describe('StudentsService 更新での受講希望回数（SPEC-009）', () => {
  let service: StudentsService;

  const emptyRecord = {
    id: 'student-uuid-3',
    email: 'suzuki@example.com',
    name: '鈴木 花子',
    phoneNumber: '090-9876-5432',
    nationality: '日本',
    desiredLessonsPerWeek: null,
    questions: null,
    submittedAt: new Date('2026-06-01T10:00:00.000Z'),
    updatedAt: new Date('2026-06-01T10:00:00.000Z'),
  };

  const prismaMock = {
    studentApplication: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const baseDto = {
    name: '鈴木 花子',
    phoneNumber: '090-9876-5432',
    nationality: '日本',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prismaMock.studentApplication.findUnique.mockResolvedValue(emptyRecord);
    prismaMock.studentApplication.update.mockImplementation(
      ({ data }: { data: object }) =>
        Promise.resolve({ ...emptyRecord, ...data }),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StudentsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: LineService, useValue: {} },
        { provide: MailService, useValue: {} },
      ],
    }).compile();

    service = module.get<StudentsService>(StudentsService);
  });

  it('受講希望回数が空の応募に回数を渡した場合、その回数を保存して返す', async () => {
    const result = await service.update('student-uuid-3', {
      ...baseDto,
      desiredLessonsPerWeek: 3,
    });

    const args = (
      prismaMock.studentApplication.update.mock.calls[0] as [
        { where: { id: string }; data: { desiredLessonsPerWeek?: number } },
      ]
    )[0];
    expect(args.where).toEqual({ id: 'student-uuid-3' });
    expect(args.data.desiredLessonsPerWeek).toBe(3);
    expect(result.desiredLessonsPerWeek).toBe(3);
  });

  it('受講希望回数を渡さなかった場合、受講希望回数は変えない', async () => {
    const result = await service.update('student-uuid-3', baseDto);

    const data = (
      prismaMock.studentApplication.update.mock.calls[0] as [
        { data: { desiredLessonsPerWeek?: number } },
      ]
    )[0].data;
    expect(data.desiredLessonsPerWeek).toBeUndefined();
    expect(result.desiredLessonsPerWeek).toBeNull();
  });

  it('存在しないIDに受講希望回数を渡した場合、NotFoundException で保存しない', async () => {
    prismaMock.studentApplication.findUnique.mockResolvedValue(null);

    await expect(
      service.update('missing', { ...baseDto, desiredLessonsPerWeek: 3 }),
    ).rejects.toThrow(NotFoundException);
    expect(prismaMock.studentApplication.update).not.toHaveBeenCalled();
  });
});
