import {
  buildStudentApplicationConfirmationBody,
  buildTeacherApplicationConfirmationBody,
  buildTeacherLineLinkUrl,
} from './notification-templates';

describe('buildTeacherLineLinkUrl', () => {
  it('公開サイトURLとメールから連携案内URLを組み立てる', () => {
    expect(
      buildTeacherLineLinkUrl(
        'yamada@example.com',
        'https://apply.example.com',
      ),
    ).toBe('https://apply.example.com/line-link?email=yamada%40example.com');
  });

  it('末尾スラッシュを許容する', () => {
    expect(
      buildTeacherLineLinkUrl(
        'yamada@example.com',
        'https://apply.example.com/',
      ),
    ).toBe('https://apply.example.com/line-link?email=yamada%40example.com');
  });

  it('応募IDがある場合はクエリに含める', () => {
    expect(
      buildTeacherLineLinkUrl(
        'yamada@example.com',
        'https://apply.example.com',
        'teacher-uuid-1',
      ),
    ).toBe(
      'https://apply.example.com/line-link?email=yamada%40example.com&applicationId=teacher-uuid-1',
    );
  });

  it('未設定時はundefined', () => {
    expect(
      buildTeacherLineLinkUrl('yamada@example.com', undefined),
    ).toBeUndefined();
    expect(buildTeacherLineLinkUrl('yamada@example.com', '')).toBeUndefined();
    expect(buildTeacherLineLinkUrl('yamada@example.com', '  ')).toBeUndefined();
  });

  it('不正なURLはundefined', () => {
    expect(
      buildTeacherLineLinkUrl('yamada@example.com', 'not-a-url'),
    ).toBeUndefined();
  });
});

describe('buildTeacherApplicationConfirmationBody', () => {
  it('LINE登録URLがある場合は本文に含める', () => {
    const body = buildTeacherApplicationConfirmationBody(
      'yamada@example.com',
      'https://apply.example.com/line-link?email=yamada%40example.com',
    );

    expect(body).toContain('yamada@example.com 様');
    expect(body).toContain('ご応募ありがとうございます');
    expect(body).toContain(
      '選考のご連絡を LINE で受け取るには、以下のリンクから登録を完了してください。',
    );
    expect(body).toContain(
      'https://apply.example.com/line-link?email=yamada%40example.com',
    );
  });

  it('LINE登録URLがない場合はリンク案内を含めない', () => {
    const body = buildTeacherApplicationConfirmationBody('yamada@example.com');

    expect(body).toContain('ご応募ありがとうございます');
    expect(body).not.toContain('/line-link');
    expect(body).not.toContain('LINE');
  });
});

describe('buildStudentApplicationConfirmationBody', () => {
  it('応募受付の確認文を組み立てる', () => {
    const body = buildStudentApplicationConfirmationBody('suzuki@example.com');

    expect(body).toContain('suzuki@example.com 様');
    expect(body).toContain('ご応募ありがとうございます');
    expect(body).toContain('応募を受け付けました');
    expect(body).not.toContain('/line-link');
    expect(body).not.toContain('LINE');
  });

  it.each([{ times: 1 }, { times: 3 }, { times: 7 }])(
    '受講希望回数が $times の場合、本文に「受講希望回数: 週$times回」を含む（SPEC-010）',
    ({ times }) => {
      const body = buildStudentApplicationConfirmationBody(
        'suzuki@example.com',
        times,
      );

      expect(body).toContain(`受講希望回数: 週${times}回`);
    },
  );

  it.each([null, undefined])(
    '受講希望回数が %s の場合、受講希望回数の行を含めない（SPEC-009、010）',
    (times) => {
      const body = buildStudentApplicationConfirmationBody(
        'suzuki@example.com',
        times,
      );

      expect(body).not.toContain('受講希望回数');
    },
  );
});
