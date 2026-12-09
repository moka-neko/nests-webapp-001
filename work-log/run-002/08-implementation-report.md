# 実装報告（run-002）

- この版は **C1〜C3**（手順7の前の準備）の分。C5 以降の節は、実装が進んだところで追記される。
- 基準：`06-design.md`（第1版と第2版。第2版が優先）、`05-spec.md`

## C1〜C3 のコミット

| 順 | SHA | 内容 | 仕様ID |
| --- | --- | --- | --- |
| C1 | bcd4494 | `git merge --no-ff origin/claude/serene-hopper-w8cv8g`（`-X` なし。親は 1c74498 と 811b319）。26ファイルの衝突を設計 1-2 の方針で解いた。P-10・P-11 の最小の直しを含む | SPEC-001、002 |
| C2 | dec5c14 | `src/mail/mail.service.from.spec.ts` のテスト名（35行目）と期待値（45行目）を「友達先生日本語会話教室 <…>」に | SPEC-015 |
| C3 | b385a27 | `docs/framework/nestjs-prisma.md`（新規）、`.github/workflows/ci.yml`（push を develop・main に、unit テストを追加） | （workflow.md） |

push はしていない。

## 変更したファイル

| ファイル | 内容 | 仕様ID |
| --- | --- | --- |
| （C1）26ファイル（`git diff --name-only --diff-filter=U` の一覧） | serene と develop の足し合わせ。解き方は `03-prototype-notes.md` の表 #1〜#25 のとおり | SPEC-001 |
| `src/teachers/weekly-interviews.ts`（C1） | 面接日程調整の一覧に履歴書を含める（`include: { resume: true }`、型を `Prisma.TeacherApplicationGetPayload` に）。P-10 | SPEC-001 |
| `src/teachers/teachers.service.ts`（C1） | `findWeeklyInterviews` の返り値に履歴書を含める（`toResponse`）。`issueMeeting` の返り値に、先に取得した履歴書を使う（`update` に `include` を付けない）。P-11 | SPEC-001 |
| `src/mail/mail.service.from.spec.ts`（C2） | 2行（上の表） | SPEC-015 |
| `docs/framework/nestjs-prisma.md`（C3、新規） | セッション開始の準備、テストの実行、型の確かめ、DB とマイグレーション、コードを触るときの注意 | （workflow.md） |
| `.github/workflows/ci.yml`（C3） | `on.push.branches` を `[main]` → `[develop, main]`。`npx prisma generate` のあとに `npm test`（unit）を追加 | （workflow.md、原則7） |

### C1 の確かめ：試しのマージ（a78ba81）との差

`git diff a78ba81 HEAD -- . ':(exclude)work-log'` は**空ではなかった**。衝突した26ファイルのうち21ファイルは試しのマージと完全に同じ。差は次の6ファイルだけ（衝突した5ファイルと、衝突しなかった `auth.ts`）（理由はどれも見た目・並びで、機能の差はない）。

| ファイル | 差 | どちらが方針に合うか |
| --- | --- | --- |
| `AGENTS.md` | 「Running」の節の最後と「Running / smoke test」の見出しの間に空行を足した | 見出しの前に空行がある今回の形がよい（試しのマージは空行なし） |
| `docs/deployment-aws-supabase.md` | 「Manual ECR image push」の節の最後と「Monday interview reminder」の見出しの間に空行を足した | 同上 |
| `apps/admin/src/lib/auth.ts` | 試しのマージでは全行 CRLF にそろっていたが、今回は git の結果のまま（CRLF 31行と LF 16行が混在） | 設計 1-2 の7「ぶつからなかったファイルは git の結果のまま」に従った |
| `apps/public/app/apply/teacher/page.tsx` | `const fe = (err as …)` の行：serene が整形した2行の形を残した（試しのマージは develop の1行） | この行は serene だけが変えた行なので、3者マージの結果（serene の形）が正しい |
| `src/mail/mail.service.ts` | import の2行の順番（`buildInterviewInvitationMailBody`、`buildStudentApplicationConfirmationBody` の順） | 名前の順。機能の差なし |
| `src/teachers/teachers.controller.ts` | 3行の import（`InterviewCandidateWindowDto`、`IssueMeetingDto`、`WeeklyInterviewsResponseDto`）を `MAX_PHOTO_SIZE_BYTES` の定数より前（import の並びの中）に置いた | 試しのマージは定数の後ろに import が残っていた。今回の形が普通の並び |

改行コード（設計 1-2 の7）：ぶつかったファイルは、試しのマージと同じ向き（CRLF か LF）で、1ファイルの中に混ぜていない。

## テストの結果

| 時点 | 実行したコマンド | 結果 |
| --- | --- | --- |
| C1 のあと | `npx jest` | 25ファイル・147件のうち 2件失敗（`mail.service.from.spec.ts`。設計 1-1 の予告どおり）、145件成功 |
| C2 のあと（C3 のあとも同じ） | `npx jest` | **25ファイル・147件すべて成功** |
| C3 のあと | `npx tsc -p tsconfig.build.json --noEmit` | 誤り 0 件 |
| C3 のあと | `npm run build:admin` | 成功 |
| C3 のあと | `npm run build:public` | 成功（Next.js、8ページ） |
| C1 のあと | `npx prisma generate` | 成功（Prisma 7.8.0）。`npm ci` も成功 |
| C3 のあと | `python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 origin/develop` | 「既存のテストの変更はありません」（承認済みの3ファイルは除かれる） |

- 単体・APIテスト：147件中147件成功（e2e は DB が要るため今回は回していない。CI で回る）
- アーキテクチャテスト：作らない（設計第2版 B-01）。違反 0 件
- `git diff origin/develop -- 'src/**/*.spec.ts'` で、消えた行は `mail.service.from.spec.ts` の2行と `teachers.service.spec.ts` の import の1行（serene 自身の変更）だけ。

## 将来のために足したもの

なし。

## 設計案になかった分岐

| 場所 | 条件 | どう決めたか |
| --- | --- | --- |
| `src/teachers/teachers.service.ts` の `create` | develop は `resume` を別に保存し、serene は `interviewCandidateDates` を計算して保存する | `data` から `resume` を除き、`interviewCandidateDates`（計算した値）を後ろに書いて上書き、`resume` は `create` で保存。両方の項目を足し合わせただけで、新しい分岐ではない |
| `src/teachers/teachers.service.ts` の `update` | 同上 | `rest` に `resume`・候補日・確定日時の3つを除いて、それぞれ保存。足し合わせ |
| `docs/framework/nestjs-prisma.md` | 設計第2版の「書くこと」にない項目を足した | 下の「推測した点」2〜4 |

## 既存のテストの変更

- 変更した：`src/mail/mail.service.from.spec.ts` の2行だけ（テスト名と期待値）。人間の承認：Q-006（`work-log/approved-test-changes.txt` に記録済み、`04-questions.md`・`05-spec.md` 決定事項3）。
- `src/teachers/teachers.service.spec.ts` の import の1行は、C1 のマージで入った serene 自身の変更（H-03 で承認済み）。私は編集していない。
- 上以外は変更していない。

## 本番に出したあとに確かめること

なし。（C1〜C3 で、外のサービスが決める値は新しく書いていない。`.env.example` と docs の値は両側が書いたものをそのまま残した。serene 側の `GOOGLE_*`、`CRON_SECRET`、`infra/dev/weekly-interview-reminder.yml` の `ApiBaseUrl`、`ADMIN_APP_BASE_URL` は、`03-prototype-notes.md` の「本番に出したあとに確かめること」のとおり、本番に出す前に実物との突き合わせが要る。）

## 推測した点

1. C1 の衝突の解き方は設計 1-2 と 03 の表どおり。表にない細かい点：`AGENTS.md` の「Tests」の節は serene の2行を残し、develop の「`npm test` には以前からの失敗がある」という1行は残さなかった（今は145→147件すべて成功で、事実と合わないため）。ただしこの一文を消すかは文書の判断なので、直すなら指示をください。
2. `docs/framework/nestjs-prisma.md` に、設計第2版にない次の3項目を足した：（a）`tsconfig.build.json` は `**/*spec.ts` を除くので、**`npx tsc -p tsconfig.build.json --noEmit` ではテストの型は見えない**こと、テストの型は `npx tsc --noEmit -p tsconfig.json` で `apps/` の行を除いて読む（2026-12-09 時点で既存の誤りが `auth.service.spec.ts`・`dev-seed.service.spec.ts` にある）こと。（b）この環境の版（ts-jest 29.4.11、TypeScript 5.9.3）が、チームの記事の確かめた版（ts-jest 29.4.15、TypeScript 6.0.3）と違うため、型の誤りのあるテストを一時ファイルで試して、jest は通り tsc は TS2322 になることを確かめた（記事の K-02 と同じ結果。一時ファイルは削除済み）。（c）改行コードが混在していて、触るファイルの今の改行コードを保つこと、`npm run lint` が `--fix` でファイルを書き換えること（`AGENTS.md` にもある）。理由：つまずきやすい点で、(a) はマネージャーの指示の書き方（`tsc -p tsconfig.build.json` で型を確かめる）だけではテストの型の誤りを見逃すため。
3. `docs/framework/nestjs-prisma.md` の「DB とマイグレーション」に、チームの記事 `prisma-7.8-migrate-order.md` への参照（確かさ「未確認」のまま）を書いた。事実の本文は書き写していない。
4. CI の unit テストの step 名は「Run API unit tests」とした（既存の step 名の書き方にそろえた）。置き場所は `npx prisma generate` のあと、`npx prisma migrate deploy` の前。
5. マネージャーの追加の指示（`isolatedModules: true` の件を使い方と参照だけにする）は、事実の本文を書き写さず、記事の K-02・K-03 を参照する形で書いた。ただし上の 2 のとおり、(a)(b) は私が試した結果を短く足している。

## 使ってみて分かったこと（チームのナレッジストアの記事への追記の材料）

- `ts-jest-29.4.md` K-02：ts-jest 29.4.11、typescript 5.9.3、jest 30.4.2（この開発リポジトリの版）でも、型の誤りのあるテスト（`const n: number = 'x'`）は jest では通り、`tsc --noEmit -p tsconfig.json` では TS2322 になった。記事の確かめた版の範囲（ts-jest 29.4.15、typescript 6.0.3）の外でも同じ。
- `tsconfig.build.json`（NestJS の標準：`**/*spec.ts` を除く）では、テストの型は確かめられない。K-03 の「`tsc --noEmit -p <tsconfig>` を別に回す」は、`<tsconfig>` にテストを含むものを選ぶ必要がある。
