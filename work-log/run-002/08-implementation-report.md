# 実装報告（run-002）

- この版は **C1〜C3**（手順7の前の準備）の節と、**C5 以降（手順8）の節**（末尾の「C5 以降」）。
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

---

# C5 以降（手順8：SPEC ごとの実装）

- 基準：`05-spec.md`、`06-design.md`（第1版の「3. API と画面」「API一覧」「関数の形」と第2版。第2版が優先）、`07-test-list.md`（テストのコミット 46e0e61）
- 作業ブランチ `nests-webapp-001/run-002`。**push はしていない**

## C5 以降のコミット

| 順 | SHA | 内容 | 仕様ID |
| --- | --- | --- | --- |
| C5 | 4990e8d | 確定面接日時があるとき、面接 URL の手入力（`PATCH …/meeting-url`）は「日時＋URL」の案内。`notifyMeeting` を3通知の並列送信（`runNotifications`）に | SPEC-004、005、006 |
| C6 | da29f8d | 月曜リマインド：確定面接日時がある応募者を対象と人数から除く。運営 LINE とメールを `allSettled` で両方送り、1つでも送れたら記録 | SPEC-006、012 |
| C7 | 5567047 | 生徒への確認メールに「受講希望回数: 週N回」。`students.service.spec.ts` の既存2件の期待値の変更（H-01 承認済み） | SPEC-010 |
| C8 | 96161ff | 先生の詳細画面の面接 URL の登録欄を1つに（`TeacherDetailPage.tsx`） | SPEC-003 |
| C9 | 592e982 | 先生の応募フォームに任意の「履歴書 URL」の欄（`apps/public/app/apply/teacher/page.tsx`） | SPEC-007、008 |
| C10 | 5c1b367 | `docs/detailed-design.md` の `MAIL_FROM` の例 | SPEC-016 |
| C11 | f054ee7 | `PATCH …/meeting-url` の Swagger の説明を、案内の出し分けに合わせる。同じファイルの prettier の指摘1行を整形 | SPEC-004、005 |
| C12 | 0e1f4a2 | `docs/detailed-design.md`・`docs/screen-design.md` を統合後の機能に合わせる | SPEC-017 |

SPEC-001・002・013 は C1（マージ）で済み、SPEC-011 は C1 のまま（変更なし）、SPEC-014 は C1 のまま（確かめだけ。下）、SPEC-015 は C2。

## 変更したファイル（C5 以降）

| ファイル | 内容 | 仕様ID |
| --- | --- | --- |
| `src/teachers/teachers.service.ts` | `updateMeetingUrl`：保存したあと、`interviewScheduledAt` があれば `notifyMeeting`（日時＋URL）、なければ `notifyMeetingUrlRegistered`（URL だけ）。`notifyMeeting`：メール・運営 LINE・応募者 LINE（連携済みのとき）を `runNotifications` に渡す | SPEC-004、005、006 |
| `src/jobs/jobs.service.ts` | 共通の検索の結果から `interviewScheduledAt` のある応募者を除く。`Promise.allSettled` で LINE とメールを両方送る。失敗はログ。全部失敗なら最初の失敗を投げ、記録しない | SPEC-006、012 |
| `src/notification/notification-templates.ts` | `buildStudentApplicationConfirmationBody(email, desiredLessonsPerWeek?)`：値があれば `受講希望回数: 週N回` の行 | SPEC-010 |
| `src/mail/mail.service.ts` | `sendStudentApplicationConfirmation(email, desiredLessonsPerWeek?)` | SPEC-010 |
| `src/students/students.service.ts` | 確認メールに `record.desiredLessonsPerWeek` を渡す | SPEC-010 |
| `src/students/students.service.spec.ts` | 既存2件の期待値を `('suzuki@example.com', 2)` に。`mockStudent` に `desiredLessonsPerWeek: 2`、`create({…})` の2か所に `desiredLessonsPerWeek` を追記（型の誤り TS2345 が消えた） | SPEC-010（H-01） |
| `src/teachers/teachers.controller.ts` | Swagger の説明、1行の整形 | SPEC-004、005 |
| `apps/admin/src/pages/TeacherDetailPage.tsx` | 見出し「面接 URL の登録と通知」の欄1つ。発行ボタンは確定面接日時があるときだけ。説明文は有無で出し分け。確認のダイアログは1種類（`MEETING_CONFIRM_MESSAGE`）。メッセージは1か所。`manualMeetingUrl` と `meetingUrlError` の状態を消した | SPEC-003 |
| `apps/public/app/apply/teacher/page.tsx` | 「履歴書 URL（任意）」（`type="url"`）。空なら送らず、入っていれば http/https か確かめる | SPEC-007、008 |
| `docs/detailed-design.md` | 列・表（TeacherApplication、StudentApplication、WeeklyInterviewReminder）、ER 図、API #1・#3・#8・#11、新しい API #13〜#17、認証の表、LINE の通知種別、環境変数、`MAIL_FROM` | SPEC-016、017 |
| `docs/screen-design.md` | 画面一覧と遷移図に ADM-14、PUB-02・03・04、ADM-05（面接 URL の登録欄）・06・07・08 | SPEC-017 |

## テストの結果（C5 以降）

実行した場所：`/home/user/nests-webapp-001`（HEAD 0e1f4a2）。

| コマンド | 結果 |
| --- | --- |
| `npx prisma generate` | 成功 |
| `npx jest` | **28ファイル・184件すべて成功**（C4 の時点で19件失敗していた新しいテストが全部通る。既存 147件も通る） |
| `npx tsc --noEmit -p tsconfig.json`（`src/`・`test/` の行） | 誤りは `auth.service.spec.ts(142)` と `dev-seed.service.spec.ts`（47、61、71、81、91）の既存分だけ。`students.service.spec.ts` の64・86行目の誤りは消えた。新しい誤りなし |
| `npx tsc -p tsconfig.build.json --noEmit` | 誤り 0 件 |
| `npm run build:admin` | 成功 |
| `npm run build:public` | 成功（Next.js） |
| `npx eslint`（C5 以降で変えた `src/` の7ファイル、`apps/admin` の `TeacherDetailPage.tsx`、`apps/public` の `page.tsx`） | 指摘なし（`--fix` なし） |
| e2e：`npm run test:e2e`（この環境の PostgreSQL 16 を `pg_ctlcluster 16 main start` で起動し、`app_test` を作り、CI と同じ環境変数で `npx prisma migrate deploy` のあと） | **2ファイル・18件すべて成功**。空の DB にマイグレーション4本が順に当たることも確認。確かめたあと PostgreSQL は止めた |
| `python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 origin/develop` | 「既存のテストの変更はありません」 |
| 同 `… 46e0e61` | 「既存のテストの変更はありません」（test-writer のテストは書き換えていない。46e0e61 から変わった `*.spec.ts` は `students.service.spec.ts` だけ） |

- 単体・APIテスト：184件中184件成功（e2e 18件中18件成功）
- アーキテクチャテスト：作らない（設計第2版 B-01）。違反 0 件。依存の向きは、この run で新しい import を足していない（既存の import だけ）

### 画面と動きの確かめ（`07-test-list.md` の「画面の確かめ方」）

API（`node dist/main`、dev-seed あり）、`vite`（admin）、`next dev`（public）を起動し、headless の Chrome（puppeteer-core、一時の場所に入れた。リポジトリは変えていない）で確かめた。

| 仕様ID | 確かめたこと | 結果 |
| --- | --- | --- |
| SPEC-003 | `grep -c "面接 URL の登録と通知"` = 1、旧い2つの見出し = 0、`<input` = 1、`manualMeetingUrl` = 0。API の呼び先は手入力が `…/meeting-url`（57行）、発行が `…/meeting`（80行） | 通った |
| SPEC-003 | 確定面接日時ありの詳細画面：説明文に日時、発行ボタンと手入力の欄＋「URLを更新して通知」の両方が出る。確定面接日時なし：説明文は「URL だけを案内します」、編集画面へのリンクが出て、発行ボタンは出ない。確認のダイアログは「応募者と運営に面接 URL を案内します。よろしいですか？」の1種類（キャンセル・OK） | 通った |
| SPEC-004・005 | 実 API で：確定面接日時ありに `PATCH …/meeting-url` → メールの件名「【面接日程のご案内】」＋運営 LINE「【面接URL発行】」、なしに → 「【面接URLのご案内】」＋「【面接URL登録】」。確定面接日時なしの `POST …/meeting` → 400 | 通った（メール・LINE は未設定のためログ出力のみ） |
| SPEC-007 | 実際に応募フォームを送信：`resumeUrl` が DB に入る。`type="url"` の欄がある。履歴書のフォームの必須の欄の行は変えていない（`git diff` の `-` 行に `required` なし） | 通った |
| SPEC-008 | 実画面の並び：基本情報 → 履歴書 → 履歴書 URL（任意）→ 質問事項 → 面接候補日（任意）→ 応募する。完了画面へ遷移した（`complete/page.tsx` はメールアドレス・LINE 登録のボタン・面接候補日を出す。変更なし） | 通った |
| SPEC-009 | 実 API で：受講希望回数なしの生徒応募は 400、ありは 201。管理画面の生徒編集は「未入力」の選択肢あり | 通った。**ただし一覧は「—」（下の「人間に確認すること」）** |
| SPEC-014 | 管理画面の見出し（`Layout.tsx`：「友達先生日本語会話教室 応募管理」）、タブ名（`index.html`：「友達先生日本語会話教室 管理画面」）、公開サイトのトップ（小見出し「友達先生日本語会話教室」＋見出し「応募フォーム」）、メールの差出人の既定（`mail.service.ts`：「友達先生日本語会話教室 <…>」） | 4か所とも SPEC-014 の文言 |

## 将来のために足したもの

なし。（`MEETING_CONFIRM_MESSAGE`（2つの確認のダイアログで共有）と `isHttpUrl`（履歴書 URL の確かめ）は、この run で使っている。）

## 設計案になかった分岐

| 場所 | 条件 | どう決めたか |
| --- | --- | --- |
| `JobsService.sendWeeklyInterviewReminder` | LINE もメールも失敗したとき、どちらのエラーを投げるか | 06 は「最初の失敗をそのまま投げる」。`allSettled` に渡した順（LINE、メール）の先頭、つまり LINE の失敗を投げる。07 の推測した点2のとおりテストはどちらでも通る |
| `JobsService`（同上） | 失敗したものをどう残すか | 06 は「ログに残す」。失敗ごとに `logger.error` |
| `TeacherDetailPage.tsx` | 説明文の「（メール・LINE）」 | 06 の表は固定の「メール・LINE」。serene の書き方（`lineUserId` があるときだけ「・LINE」）を残した。画面の表示だけで、送る内容は変わらない |
| `TeacherDetailPage.tsx` | 発行済み（`meetingEventId` あり）のときの補足文 | serene の補足文（同じ予定の日時を更新し、同じURLで再通知する）を、説明文の末尾に残した |

## 既存のテストの変更

- 変更した：`src/students/students.service.spec.ts`。`create` の2件（「応募を作成し運営LINE通知と確認メールを送信する」「運営LINEが失敗しても確認メールは送信する」）の `sendStudentApplicationConfirmation` の期待値を `('suzuki@example.com')` → `('suzuki@example.com', 2)` に。`mockStudent` に `desiredLessonsPerWeek: 2` を追記し、`service.create({…})` の2か所に `desiredLessonsPerWeek: mockStudent.desiredLessonsPerWeek` を追記（型の誤りを直す）。人間の承認：H-01（2026-12-09、`work-log/approved-test-changes.txt` に記録済み、`06-design.md` 第2版 5）
- 上以外の既存のテスト、test-writer の新しいテスト（46e0e61）は変更していない。reviewer が見る `git diff origin/develop` の、承認済み3ファイルで消えた行：`mail.service.from.spec.ts` の2行（C2）、`students.service.spec.ts` の期待値の2行（C7）、`teachers.service.spec.ts` の import の1行（serene 自身の変更、H-03）。これ以外に消えた行はない。

## 本番に出したあとに確かめること

なし。（C5 以降で、外のサービスが決める値・公開のアドレス・環境変数の値は新しく書いていない。`docs/detailed-design.md` の環境変数の表に足した `OPERATOR_NOTIFICATION_EMAILS`、`GOOGLE_*`、`INTERVIEW_DURATION_MINUTES` は、`.env.example` の既存の説明を書き写したもので、実際の値は書いていない。）

## 推測した点（C5 以降）

1. 確認メールの本文の形：`…応募を受け付けました。` の次の行（空行なし）に `受講希望回数: 週N回`。05 の SPEC-010 は「載せる」だけ。06 の R-05 のとおり、運営 LINE の書き方にそろえた。値がない、または 0 のときは行を出さない（運営 LINE の `if (desiredLessonsPerWeek)` と同じ）。
2. 管理画面の細部（06 が implementer に任せたもの）：確認のダイアログの文（「応募者と運営に面接 URL を案内します。よろしいですか？」）、手入力欄のラベル「面接 URL を手入力する場合」、空の入力のメッセージ「面接 URL を入力してください」（develop の「Google Meet URL を入力してください」から変更）、手入力が成功したときのメッセージ（serene の発行の成功と同じ「面接URLを登録し、応募者と運営グループへ通知しました」）、ボタンの見た目（発行は青、手入力は白枠）。
3. 状態の整理：06 は「develop の `meetingUrl…` 一式（手入力）を残す」と書いたが、「結果のメッセージを1か所に出す」ために、develop の `meetingUrlError` をやめて serene の `meetingError`・`meetingMessage` に一本化した（手入力と発行のどちらの成功・失敗も、欄の下の同じ2つの表示）。`meetingUrlInput`、`meetingUrlConfirmOpen`、`meetingUrlMutation` は残した。
4. 公開フォームの履歴書 URL の欄の位置：履歴書の節の最後（本人希望記入欄のあと）。質問事項の前。06 の「基本の項目 → 履歴書の入力 → 履歴書 URL → 面接候補日」に合わせた（質問事項は C1 の並びのまま、履歴書 URL と面接候補日の間）。補足文「履歴書を公開しているページがある場合は、URL を入力してください。」は私の文。入っていれば http/https の URL か画面で確かめる（サーバーの `@IsUrl()` の再チェックは C1 のまま）。
5. 設計書（SPEC-017）：06 の「R-07」の範囲に加えて、API #1 の表に `resume`（履歴書のフォーム入力）の1行、PUB-02 の表に `resume` の1行を足した（履歴書 URL が任意になる理由なので）。TeacherResume の表そのものは足していない。API の番号 #13〜#17 は私が振った（既存の最後が #12）。画面の番号 ADM-14 は、番号の振り直しを避けて最後に足した。`AGENTS.md`・`docs/deployment-aws-supabase.md` は変えていない（C1 で両側の節が並んでいる）。
6. `docs/screen-design.md` の ADM-06 にあった「毎週月曜の運営 LINE は、応募者ごとにこの画面の URL を通知する」は、SPEC-002（通知の URL は1つ）と合わなかったので、「ADM-14 などからこの画面へ移る」に直した。
7. `teachers.controller.ts` の Swagger の説明を直し、同じファイルの prettier の指摘が出ていた1行（`updateMeetingUrl` の呼び出し。develop から以前からある）を、変更したファイルの `eslint` を通すために整形した。
8. e2e は、この環境にある PostgreSQL 16 を起動して回した（CI と同じ接続と環境変数）。`docs/framework/nestjs-prisma.md` には、この手順は書いていない（この環境固有で、CI が本物の確かめのため）。

## 人間に確認すること（マネージャー経由）

| # | 内容 | 選択肢 |
| --- | --- | --- |
| Q-A | SPEC-009 は「管理画面では『未入力』と出し、あとから入れられる」。C1（serene）の管理画面は、生徒の**編集**画面のセレクトでは「未入力」と出すが、**一覧**では受講希望回数が空のとき「—」と出す。06（3-4）は「C1 のまま」と書いたので変えていない。一覧も「未入力」にそろえるか | 1：一覧も「未入力」にする（`StudentsListPage.tsx` の1行。実装はすぐできる）／2：今のまま（一覧は「—」、編集は「未入力」） |

---
## 第2版（差し戻し理由：レビューの必須の指摘 R-01 ほか）

差し戻し1回目。対応した指摘：09 の R-01（必須）・R-02（提案）、10 の B-13・B-14（やりすぎのレビューの提案）。

### 直したもの

| # | 場所 | 直し方 | 根拠 |
| --- | --- | --- | --- |
| R-01 | `src/teachers/teachers.service.ts` と `src/students/students.service.ts` の `runNotifications`（同じ形の private。マネージャーの判断で両方そろえた） | 失敗した通知を**すべて** `logger.error('Failed to send notification', reason)` で残してから、これまでどおり最初の失敗を投げる。呼び出し元（`.catch` でログに残し、API は成功を返す）は変えていない。`JobsService`（失敗ごとに `logger.error`）と扱いがそろった | 原則5（例外の握りつぶし）、原則4 |
| R-02 | `docs/detailed-design.md:765` | 「面接URL登録」を実際の文面 `【面接URL登録】` に直した | 原則2（`notification-templates.ts:252`） |

- 最初の失敗は、新しいログと呼び出し元のログの2回出る（呼び出し元の文言は「どの操作で失敗したか」を示すため残した）。2つ目以降は、新しいログで1回ずつ残る。
- 改行コード：`students.service.ts`・`detailed-design.md` は CRLF のまま、`teachers.service.ts` は LF のまま（prettier --write は使っていない）。

### B-13・B-14 への対応

| # | 対応 | 理由 |
| --- | --- | --- |
| B-13（`isHttpUrl` と自前のエラー表示をやめ、`type="url"` とサーバーの検証に任せる） | **見送り** | 重複ではなく役割が違う。(1) ブラウザの `type="url"` は `ftp://` なども通し、サーバーの `@IsUrl()`（`create-teacher.dto.ts:65`）も既定で ftp を通すので、http/https だけを通す確かめは自前の関数だけが担っている。(2) サーバーの誤りを画面に出す仕組み（`fieldErrors`）は、`apps/public/lib/api.ts` の `parseFieldErrors` で class-validator の英語のメッセージ（「resumeUrl must be a URL address」）をそのまま欄に出すので、任せると公開フォームの利用者に英語の文が出る。(3) `isHttpUrl` は 08（C5 以降）の推測した点4で書いた、画面での確かめ（SPEC-007）の一部で、外すと画面の動きが変わる。直すなら DTO の `protocols` 指定とメッセージの日本語化を含む別の変更になり、この差し戻しの範囲を超える |
| B-14（整形だけの変更を別コミットにする） | **見送り**（記録のみ） | コミットの履歴を作り直すことになり（push 前でも、reviewer が見た SHA が変わる）、得るものが差分数行の読みやすさだけ。整形は `eslint`（prettier のルール）を通すために入れたもので、戻すと eslint の指摘が出る。`ci.yml` の `on.push` は B-03 への対応でそのまま残す。balance-reviewer も「記録のみ」としている |

どちらも既存のテストの変更は要らない（採らない理由は上のとおりで、テストとは別）。

### 確かめ（この差し戻し）

| 確かめ | 結果 |
| --- | --- |
| `npx jest` | 28ファイル・184件すべて成功（R-01 の前と同じ。既存・46e0e61 のテストは変えていない） |
| `npx tsc -p tsconfig.build.json --noEmit` | エラーなし |
| `npx tsc --noEmit -p tsconfig.json`（`src/`・`test/` の行） | `auth.service.spec.ts`・`dev-seed.service.spec.ts` の既存の型エラーだけ（origin/develop から変えていないファイル。この差し戻しで増減なし） |
| `npx eslint`（変更した2つの `src/` ファイル） | 指摘なし |
| 画面 | 触っていないので `npm run build:public` は実行していない |

### test-writer への情報（R-01 のテストの観点）

`teachers.service.spec.ts`・`students.service.spec.ts` に、次の観点を足すとよい（書いていない）。
1. 通知のうち2つ以上が失敗したとき、`logger.error`（`Logger.prototype.error` のスパイ）が失敗の数だけ呼ばれる（呼び出し元の1回を含めると数がずれるので、`runNotifications` 由来の `'Failed to send notification'` の呼び出しで数える）。
2. そのとき API（`create` など）は例外を投げずに成功を返す（これまでの動き）。
3. 1つだけ失敗したときも、残りの通知は送られる（既存のテストが通っている）。

### 将来のために足したもの

なし。

### 推測した点（第2版）

1. R-01 で、最初の失敗が2回ログに出る（新しいログ＋呼び出し元の `.catch`）のを許した。重ならないようにするには、呼び出し元の `.catch` との役割を変える（`runNotifications` が投げない、など）必要があり、呼び出し元の動きを変えない指示に合わなかった。
2. ログの文言 `Failed to send notification` は私の案（呼び出し元の文言は操作ごとに違い、`runNotifications` は操作を知らないため、短くした）。
3. B-13・B-14 の見送りは私の判断（指示により1回だけのやり取り）。

### 本番に出したあとに確かめること

なし。

---
## 第3版（SPEC-018・019・021 の追加）

SPEC-020 は人間の回答待ち（Q-018〜Q-020）なので、今回は実装していない。コミット：`6408da3`（作業ブランチ `nests-webapp-001/run-002`。push していない）。

### 実装したもの

| 仕様ID | 場所 | 内容 | 根拠 |
| --- | --- | --- | --- |
| SPEC-018 | `apps/admin/src/pages/StudentsListPage.tsx:78` | 受講希望回数が空のとき `'—'` を `'未入力'` にした（編集画面と同じ文言） | 05 SPEC-018、Q-014（1） |
| SPEC-018 | `docs/screen-design.md:618`（CRLF のまま） | 「空（以前の応募）は「—」」を「未入力」（編集画面と同じ）に直した | 07 第3版の確かめ方 |
| SPEC-019 | `apps/admin/src/pages/StudentEditPage.tsx:146` | 「未入力」の選択肢に `disabled={Boolean(data.desiredLessonsPerWeek)}`。入っているときは選べない（灰色）。空のときは今のとおり選ばれている。送る処理（空なら `undefined`）は変えていない | 05 SPEC-019、Q-015（2）、09 T-09 |
| SPEC-021 | `src/jobs/jobs.service.ts`（`sendWeeklyInterviewReminder`） | メールの送り先が0人のとき、`MailService.sendMail` を呼ばず、失敗した `Promise`（`Error('No operator mail recipients')`）を `Promise.allSettled` に渡す。既存の流れで、失敗として `logger.error` に残り、LINE が送れていれば「今週は送った」と記録し、LINE も失敗したらエラーで記録しない。`MailService` は変えていない | 05 SPEC-021、Q-017（2）、09 T-11、SPEC-006 |

SPEC-021 は新しい分岐を1つ足しただけで、メール失敗の数え方・ログ・記録の流れは既存のものを使っている（`allSettled` の外に特別な処理を作っていない）。

### 確かめ

| 確かめ | 結果 |
| --- | --- |
| `npx jest` | 232件中、220件成功、12件失敗。失敗は `teachers.service.spec.ts` の SPEC-020 の新しいテスト12件だけ（07 の「失敗」と書いた teachers の12件と一致。人間の回答待ちのため想定どおり）。`jobs.service.spec.ts` の SPEC-021 の6件（新しい失敗4件を含む）はすべて成功。既存の211件は成功のまま |
| `npx tsc -p tsconfig.build.json --noEmit` | エラーなし |
| `npx tsc --noEmit -p tsconfig.json`（`src/`・`test/` の行） | `auth.service.spec.ts(142)`・`dev-seed.service.spec.ts`（47、61、71、81、91）の既存の誤りだけ。増減なし |
| `npx eslint src/jobs/jobs.service.ts` | 指摘なし |
| `npx eslint`（`apps/admin` で、変更した2ファイル） | `StudentEditPage.tsx:37` の `react-hooks/set-state-in-effect` が1件。**私の変更の前からある**（`git stash` して同じ指摘が出ることを確かめた。`useEffect` の中の `setForm` の既存の書き方。今回は直していない）。`StudentsListPage.tsx` は指摘なし |
| `npx prettier --check`（`apps/admin` の2ファイル） | 変更の前から指摘あり（`git stash` で確かめた。管理画面は prettier のルールで整形されていない）。`jobs.service.ts` は指摘なし。管理画面のファイルは整形し直していない |
| `npm run build:admin` | 成功（`tsc -b` を含む） |
| `python3 scripts/check-tests-unchanged.py … bacfcd0` | 既存のテストの変更はありません |
| 07 の SPEC-018 の grep | `StudentsListPage.tsx` の受講希望回数の空は `'未入力'`、`—` は残っていない。`screen-design.md:618` は「未入力」 |
| 07 の SPEC-019 の grep | `StudentEditPage.tsx:146-148` の「未入力」に `disabled`（`data.desiredLessonsPerWeek` が入っているとき）。空のとき `disabled` は `false` |
| 目視（起動して画面で見る） | **していない**。この環境に DB（PostgreSQL）と API の起動の用意がなく、画面は API のデータがないと開けない。07 の目視3通り（空の応募で保存できる／入っている応募で「未入力」が選べない／空の応募を回数をいじらず保存してもエラーにならない）は、reviewer か人間が確かめてほしい。3つ目は、送る処理を変えていない（空なら `undefined`）ことと、第2版の `update-student.dto.spec.ts`・`students.service.update.spec.ts` で API 側を確かめ済みであることが根拠 |

### 将来のために足したもの

なし。

### 推測した点（第3版）

1. SPEC-021 の「送り先0人」の判定を、`sendMail` を呼ぶ前（`mailRecipients.length === 0`）に `JobsService` で行った。07 の推測した点5どおり、テストは「送り先0人でも `sendMail` を呼ぶか」を決めていない。呼ばない形にしたのは、`MailService` が0件をスキップする既存の動き（T-05）と二重にならず、かつ失敗として数えるのに、`MailService` を変えずに済むため。
2. エラーのログの文言は `Failed to send weekly interview reminder`（既存）に、理由 `No operator mail recipients`（私の案）が付く。
3. SPEC-019 は、選択肢に出したまま `disabled`（灰色で選べない）にした。「出さない」でも仕様を満たすが、今の値が空でないことが分かるよう、見えるまま選べなくする方を選んだ（Q-015 の「選べないようにする」の範囲内）。
4. 画面の `data.desiredLessonsPerWeek` を「入っている」の判定に使うので、保存したあと再取得されるまでは、保存前の値で判定される（保存後の画面の動きは変えていない。保存後に一覧へ戻る動きがあるため、実害はない見込みだが目視では確かめていない）。

### 本番に出したあとに確かめること

なし。

### 追記（SPEC-020・Q-018）

コミット `5b8b6e8`（`src/teachers/teachers.service.ts`、`src/teachers/teachers.service.spec.ts`、`docs/detailed-design.md`）。人間の回答（Q-018〜Q-020、「おすすめで」）に沿った。

#### 実装したもの

| 仕様ID | 場所 | 内容 | 根拠 |
| --- | --- | --- | --- |
| Q-018 | `src/teachers/teachers.service.spec.ts` の最上位の `beforeEach`・`afterEach`（**既存のテストの変更。人間が承認済み、`approved-test-changes.txt` にある**） | `beforeEach` の先頭に `jest.useFakeTimers({ now: 2026-10-20T03:00:00Z, doNotFake: [Date 以外すべて] })`、`afterEach`（新規）に `jest.useRealTimers()` を追記。既存の行・期待値は変えていない（25行の追加だけ、消えた行なし）。SPEC-020 の describe の準備と同じやり方 | Q-018（1） |
| SPEC-020 | `teachers.service.ts` `updateMeetingUrl` | `findOneOrFail` の結果の `interviewScheduledAt` を、**保存の前**に `assertScheduledAtNotPast` で確かめ、今より過去なら `BadRequestException`。確定面接日時がなければ何もしない（URL だけの案内は変わらない） | 05 SPEC-020、Q-020（1） |
| SPEC-020 | 同 `issueMeeting` | `notify`（既定 true）が true のときだけ、**Google の予定を作る前・保存の前**に同じ確かめ。`notify: false` はエラーにしない | 05 SPEC-020、Q-019（1）、Q-020（1） |
| SPEC-020 | 同 `assertScheduledAtNotPast`（新しい private メソッド） | `interviewScheduledAt.getTime() < Date.now()` のときだけエラー（ちょうど今は過去でない）。文言は「確定面接日時が過去になっています。日時を直してから面接URLを登録してください」 | 05 SPEC-020 |
| SPEC-020 | `docs/detailed-design.md`（CRLF のまま） | API #13（PATCH …/meeting-url）と #14（POST …/meeting）のエラーの行に、400の条件を足した | 依頼 |

#### 確かめ

| 確かめ | 結果 |
| --- | --- |
| `npx jest` | 31スイート、**238件すべて成功**（SPEC-020 のテスト18件、Q-018 で時計を固定した既存の19件を含む） |
| `npx tsc -p tsconfig.build.json --noEmit` | エラーなし |
| `npx tsc --noEmit -p tsconfig.json`（`src/`・`test/` の行） | `auth.service.spec.ts(142)`・`dev-seed.service.spec.ts`（47、61、71、81、91）の既存の誤りだけ。増減なし |
| `npx eslint`・`npx prettier --check`（`teachers.service.ts`・`teachers.service.spec.ts`） | 指摘なし |
| `python3 scripts/check-tests-unchanged.py … 46e0e61`（bacfcd0・a392f52 でも） | 既存のテストの変更はありません（承認済みの `teachers.service.spec.ts` は除外） |
| 管理画面でエラーの文が出ること | **画面では確かめていない**（DB・API の起動の用意がない。第3版と同じ）。コードで確かめた：`apps/admin/src/lib/api.ts` が API の応答の `message` をそのままエラーの文にし、`TeacherDetailPage.tsx` の `onError`（面接URLの登録 73行、発行 95行）が `setMeetingError(err.message)` で画面に出す。API のエラーは `BadRequestException` の文がそのまま `message` になる。画面の目視は reviewer か人間が確かめてほしい（面接日時が過去の応募で、面接URLを登録または発行する） |

#### 将来のために足したもの

なし。

#### 推測した点（SPEC-020・Q-018）

1. エラーの文言（上の1文）は私の案。05 に文言の指定はない。
2. 時計の固定は 2026-10-20T03:00:00Z（12:00 JST）。既存のテストの確定面接日時（2026-10-21T05:00Z）より前であればよい。Q-018 の「2026-10-20」だけの指定のため時刻は私が決めた。
3. `afterEach` は新しく足した（既存にはなかった）。`jest.useRealTimers()` を各テストの後に戻すため。SPEC-020 の describe の `afterEach` と二重になるが害はない（どちらも `useRealTimers`）。
4. `updateMeetingUrl` では、確定面接日時が過去でも、確定面接日時がない場合と同じく `notify` の概念がないため（常に通知する）、常に確かめる。

#### 本番に出したあとに確かめること

なし。
