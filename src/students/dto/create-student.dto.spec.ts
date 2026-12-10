import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateStudentApplicationDto } from './create-student.dto';

describe('CreateStudentApplicationDto の受講希望回数（SPEC-009）', () => {
  const base = {
    email: 'suzuki@example.com',
    name: '鈴木 花子',
    phoneNumber: '090-9876-5432',
    nationality: '日本',
  };

  const errorProperties = async (body: object): Promise<string[]> => {
    const dto = plainToInstance(CreateStudentApplicationDto, body);
    const errors = await validate(dto);
    return errors.map((error) => error.property);
  };

  it('受講希望回数がない場合、誤りになる', async () => {
    expect(await errorProperties(base)).toContain('desiredLessonsPerWeek');
  });

  it.each([0, 8, 1.5, -1])(
    '受講希望回数が %s の場合、誤りになる',
    async (times) => {
      expect(
        await errorProperties({ ...base, desiredLessonsPerWeek: times }),
      ).toContain('desiredLessonsPerWeek');
    },
  );

  it.each([1, 2, 7])(
    '受講希望回数が %i の場合、誤りにならない',
    async (times) => {
      expect(
        await errorProperties({ ...base, desiredLessonsPerWeek: times }),
      ).toEqual([]);
    },
  );
});
