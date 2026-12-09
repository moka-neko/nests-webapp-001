import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateTeacherApplicationDto } from './create-teacher.dto';

describe('CreateTeacherApplicationDto', () => {
  const base = {
    email: 'yamada@example.com',
    nameKanji: '山田 太郎',
    nameKatakana: 'ヤマダ タロウ',
    age: 25,
    workLocation: '東京都',
  };

  it('履歴書URLがなくても、応募として受け付ける（SPEC-007）', async () => {
    const dto = plainToInstance(CreateTeacherApplicationDto, base);

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });
});
