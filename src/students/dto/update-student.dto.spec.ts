import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateStudentApplicationDto } from './update-student.dto';

/**
 * SPEC-009：管理画面の更新（PUT）では、受講希望回数は任意。渡すときは 1〜7 の整数。
 * （応募時の必須は create-student.dto.spec.ts）
 */
describe('UpdateStudentApplicationDto の受講希望回数（SPEC-009）', () => {
  const base = {
    name: '鈴木 花子',
    phoneNumber: '090-9876-5432',
    nationality: '日本',
  };

  const errorProperties = async (body: object): Promise<string[]> => {
    const dto = plainToInstance(UpdateStudentApplicationDto, body);
    const errors = await validate(dto);
    return errors.map((error) => error.property);
  };

  it('受講希望回数がない場合、誤りにならない（今の値のまま）', async () => {
    expect(await errorProperties(base)).toEqual([]);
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
