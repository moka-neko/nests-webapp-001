import { Test, TestingModule } from '@nestjs/testing';
import { MailService } from './mail.service';

// SPEC-003: MAIL_FROM が未設定のときの差出人名の既定。
// 既存の mail.service.spec.ts は変えず、差出人の既定だけをこのファイルで確認する。

const sendMailMock = jest.fn().mockResolvedValue(undefined);

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({
    sendMail: sendMailMock,
  })),
}));

describe('MailService 差出人の既定（SPEC-003）', () => {
  let service: MailService;
  const originalEnv = process.env;

  beforeEach(async () => {
    process.env = { ...originalEnv };
    sendMailMock.mockClear();

    const module: TestingModule = await Test.createTestingModule({
      providers: [MailService],
    }).compile();

    service = module.get<MailService>(MailService);
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it.each([['noreply@example.com'], ['apply-admin@tomodachi.example.jp']])(
    'MAIL_FROMが未設定でMAIL_USERが%sの場合、差出人は「友達先生日本語会話教室応募管理 <MAIL_USER>」になる',
    async (mailUser) => {
      process.env.MAIL_HOST = 'smtp.example.com';
      process.env.MAIL_USER = mailUser;
      delete process.env.MAIL_FROM;

      await service.sendMail('to@example.com', '件名', '本文');

      expect(sendMailMock).toHaveBeenCalledTimes(1);
      expect(sendMailMock.mock.calls[0][0].from).toBe(
        `友達先生日本語会話教室応募管理 <${mailUser}>`,
      );
    },
  );

  it('MAIL_FROMが設定されている場合、既定ではなくMAIL_FROMの値が差出人になる', async () => {
    process.env.MAIL_HOST = 'smtp.example.com';
    process.env.MAIL_USER = 'noreply@example.com';
    process.env.MAIL_FROM = '別の名前 <other@example.com>';

    await service.sendMail('to@example.com', '件名', '本文');

    expect(sendMailMock.mock.calls[0][0].from).toBe(
      '別の名前 <other@example.com>',
    );
  });
});
