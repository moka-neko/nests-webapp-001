# レビュー（run-002：serene を develop に統合する）

- レビューした版：作業ブランチ `nests-webapp-001/run-002` の HEAD 7453a26（コードは 0e1f4a2 まで）
- 基準：`05-spec.md`、`06-design.md`（第2版が優先）、`07-test-list.md`、`08-implementation-report.md`、`docs/framework/nestjs-prisma.md`、`work-log/approved-test-changes.txt`、原則（`docs/principles/`）
- 範囲：C1（bcd4494）は「衝突の解き方が 06 の 1-2 の方針どおりか」と「develop にしかない機能（SPEC-001 の列挙）が消えていないか」だけを見た。C5〜C12（4990e8d〜0e1f4a2）は仕様と原則に沿っているかを詳しく見た。C2・C3 は差分を読んだ。

## 確かめたこと

### C1（マージ）

| 見たこと | 結果 |
| --- | --- |
| 親 | 1c74498（origin/develop e2ebd1e を含む）と 811b319（serene）。どちらも HEAD の祖先 |
| 試しのマージ（a78ba81）との差（06 1-2 の6） | 6ファイル（AGENTS.md・deployment の空行、`auth.ts` の改行コード、`teacher/page.tsx` の1行の整形、`mail.service.ts` の import の順、`teachers.controller.ts` の import の位置）。08 の表のとおりで、機能の差はない。`auth.ts` は serene 側がすでに CRLF・LF の混在で、ぶつかっていないファイルなので「git の結果のまま」（1-2 の7）に合う |
| develop から HEAD で消えたファイル | なし |
| develop から HEAD で消えた行（改行コード・空白の違いを除く） | develop の行が消えたのは、(a) 文言（SPEC-014：`MAIL_FROM` の既定・例、管理画面の見出し・タブ名、公開トップの見出し）、(b) serene が整形し直した行（同じ中身が複数行になっただけ）、(c) 両側が同じ行を変えたところで serene を残したもの（`buildOperatorTeacherApplicationMessage` は serene の候補日の行＋develop の `resumeUrl ?? 'フォーム入力（管理画面で確認）'` の両方が残っている、`TeachersService.update` は develop の `resume` と serene の候補日・確定日時の両方を保存）、(d) C5 以降の SPEC の変更。develop の機能を消したものはない |
| develop にしかない機能（SPEC-001 の列挙） | `.github/workflows/`（deploy の待ち、ECR）、`src/dev-seed`、`src/admin`、`src/auth`、`src/line`、`src/storage`、`test/` は develop から**1行も消えていない**（足されたのは serene の `deploy-scheduler` と `ci.yml` の C3 だけ）。履歴書のフォーム入力と顔写真（`TeacherResume`、`resume` の保存）、生徒の確認メール（`sendStudentApplicationConfirmation`）、ログイン後に元の画面へ戻る導線（serene）と develop のログインの組み合わせも残っている |
| `AGENTS.md`（08 の推測した点1） | 消えた develop の行（SQLite の説明、「`npm test` には以前からの失敗がある」ほか）は、マージの起点（271b8c2）にあった行を serene が書き換えたもので、develop が足した行ではない。3者マージで serene を残した結果で、1-2 の1（serene を残す）に合う。develop が足した Docker / ECR の行は残っている。指示は要らないと考える |

### 既存のテストの変更（06 第2版 5）

- `python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 origin/develop`（agents-dev-team で実行）：「既存のテストの変更はありません（基準：origin/develop）」
- `python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 46e0e61`：「既存のテストの変更はありません（基準：46e0e61）」
- 承認済みの3ファイルの `git diff origin/develop HEAD` で消えた行（目で確かめた）：
  | ファイル | 消えた行 | 承認した行と同じか |
  | --- | --- | --- |
  | `src/mail/mail.service.from.spec.ts` | テスト名（「…友達先生日本語会話教室応募管理 <MAIL_USER>…」）と期待値（`友達先生日本語会話教室応募管理 <${mailUser}>`）の2行 | 同じ（Q-006）。`MAIL_FROM` 設定時の1件は変わっていない |
  | `src/students/students.service.spec.ts` | `).toHaveBeenCalledWith('suzuki@example.com');` の2行 | 同じ（H-01）。ほかは追記だけ（`mockStudent` の `desiredLessonsPerWeek: 2`、`create({…})` の2か所の引数） |
  | `src/teachers/teachers.service.spec.ts` | `import { NotFoundException } from '@nestjs/common';` の1行 | 同じ（H-03） |
- test-writer のテスト（46e0e61）から HEAD までに消えた行：`students.service.spec.ts` の上の2行だけ（46e0e61 のテストは書き換えられていない）。
- アーキテクチャテストの決まりを書いた設定（ESLint・jest・tsconfig・package.json）：origin/develop から変更なし（このプロジェクトにアーキテクチャテストはない：06 第2版 B-01）。依存の向きは目で見た：Controller が Prisma を import していない、`src/common` が個別機能を import していない、`jobs → teachers` の一方向（teachers から jobs への import なし）。
- テストの期待値の出どころ：C4 の新しいテスト（`teachers.service.spec.ts`、`jobs.service.spec.ts` の追記ほか）の期待値は、05 の SPEC と 06 の表（文面 `【面接URL発行】`、`受講希望回数: 週N回`、日時の書き方）から取られていて、実装から作ったものは見当たらない。

### 実行したテスト

- `npx prisma generate` のあと `npx jest --coverage`：28ファイル・184件すべて成功。

## 指摘一覧

| # | 場所（ファイル:行） | 原則 | 重さ（必須／提案） | 理由 | 直し方の案 |
| --- | --- | --- | --- | --- | --- |
| R-01 | `src/teachers/teachers.service.ts:438-446`（`runNotifications`）、呼び出し `:144`・`:265`。C5 で `notifyMeeting`（`:327-360`）もこれを使うようになった | 原則5 | 必須 | `runNotifications` は失敗した通知のうち**最初の1つだけ**を投げ、呼び出し元の `.catch` はそれだけをログに残す。2つ目以降の失敗（例：メールと応募者 LINE の両方が失敗）はどこにも残らない（例外の握りつぶし）。同じ run の `JobsService`（`src/jobs/jobs.service.ts:84-89`）は失敗ごとに `logger.error` していて、扱いがそろっていない。C12 で書いた設計書（`docs/detailed-design.md` API #13 の3「失敗はログに残す」）とも合わない。`runNotifications` は develop 由来の形（06 3-2 で「そろえる」とした）だが、C5 で面接の案内（日時＋URL）にも広がった | `runNotifications` の中で、rejected の結果をすべて `logger.error` してから最初の失敗を投げる（または投げずに済ませる）。既存のテストの期待値は変わらない見込み。`src/students/students.service.ts` の同じ名前の private も同じ形（develop 由来）なので、直すならそろえるかをマネージャーが決める |
| R-02 | `docs/detailed-design.md:765`（API #13 の表、「なし」の行の運営グループ LINE） | 原則2 | 提案 | 運営への通知の文面が「面接URL登録」と書かれているが、実際の文面は `【面接URL登録】`（`src/notification/notification-templates.ts:252`）。同じ表の「あり」の行は `【面接URL発行】` と括弧つきで書いていて、そろっていない。06 第1版 3-1 の表の書き方がそのまま写っている | 「【面接URL登録】」にそろえる |

## 未テスト分岐の一覧

網羅率：`npx jest --coverage`（unit だけ。e2e は含まない）で、全体 文 78.31%・分岐 70.58%。この run で触ったファイル：`jobs.service.ts` 分岐 82.14%、`teachers.service.ts` 76.78%、`students.service.ts` 81.25%（コンストラクタの既定値だけ）、`mail.service.ts` 78.57%、`notification-templates.ts` 85%、`update-student.dto.ts` 関数 0%。下の表は、通っていない分岐のうち、この run の変更と統合（C1）に関係するものを、コードを読んで仕様と照らした。

### 技術的なもの（test-writer へ）

| # | 場所（ファイル:行） | 条件 | 分類の案（技術的／業務的／迷う） | 関係する仕様ID |
| --- | --- | --- | --- | --- |
| T-01 | `src/teachers/teachers.service.ts:347`（`notifyMeeting`） | 確定面接日時があり、応募者が **LINE 未連携**（`lineUserId` なし）のとき、応募者 LINE は送らず、メールと運営 LINE だけ送る。C4 の新しいテストは全部 `lineUserId: 'U-teacher'` で、false の側が一度も通っていない（手入力・発行の両方） | 技術的（仕様は「LINE 連携済みなら LINE」で明確） | SPEC-004 |
| T-02 | `src/students/dto/update-student.dto.ts:33-44`、`src/students/students.service.ts:44-53`（`update`） | 生徒の更新（PUT）で、受講希望回数が空の応募に**あとから入れられる**（1〜7 は受け付け、0・8・小数は 400、なしは今の値のまま）。DTO・サービスともテストなし（test-writer が知らせたもの） | 技術的（SPEC-009 の後半と 06 D-3「管理画面の更新：任意・1〜7」で決まっている） | SPEC-009 |
| T-03 | `src/teachers/teachers.service.ts:157-180`（`update`。C1 で develop の `resume` と serene の候補日・確定日時を足し合わせたところ） | `interviewScheduledAt` を渡したとき（日時を保存する／空文字で `null` に戻す）、`interviewCandidateDates` を渡したとき、`resume` と一緒に渡したとき。unit では `rest` だけの1通りしか通っていない（`resume` の保存は e2e `teachers-resume.e2e-spec.ts` で通る） | 技術的（serene・develop のとおりの動き。統合で壊れていないことの確かめ） | SPEC-001、002 |
| T-04 | `src/teachers/teachers.service.ts:290-295`（`resolveEditableCandidateDates`） | 管理画面の更新で、候補日の形が正しくないと 400 | 技術的 | SPEC-002 |
| T-05 | `src/mail/mail.service.ts:45-49`（`sendMail`） | 宛先が配列のとき（月曜リマインドの経路）にカンマでつなぐ、宛先が0件ならスキップする。`JobsService` のテストは `MailService` をモックしていて、配列の経路が一度も通っていない | 技術的（ただし T-08 を参照） | SPEC-011 |
| T-06 | `src/jobs/jobs.service.ts:67` | `ADMIN_APP_BASE_URL` が未設定のとき `http://localhost:5173` を使う | 技術的（テストは不要と考える。設定の既定値） | SPEC-002 |
| T-07 | `src/teachers/teachers.service.ts:330`（`notifyMeeting` の先頭の `return`）、`src/teachers/weekly-interviews.ts:46`（`?? ''`） | 面接 URL か確定面接日時がないときに何もしない／週に候補日がない応募者を除く。どちらも呼び出し元の条件で通らない守りの分岐 | 技術的（テストは不要と考える） | SPEC-004、002 |

### 業務的なもの・迷うもの（人間へ）

| # | 場所（ファイル:行） | 条件 | 分類の案（技術的／業務的／迷う） | 関係する仕様ID |
| --- | --- | --- | --- | --- |
| T-08 | `apps/admin/src/pages/StudentsListPage.tsx:76-78` | 受講希望回数が空のとき、**一覧は「—」**、編集画面は「未入力」（implementer の Q-A）。下の「Q-A への見解」 | 業務的（表示の決めごとと、仕様の文言との食い違い） | SPEC-009 |
| T-09 | `apps/admin/src/pages/StudentEditPage.tsx:55-57` | 編集で「未入力」を選んで保存すると `undefined` を送るので、**一度入れた受講希望回数を空に戻せない**（値は変わらず、画面は保存できたように見える）。SPEC-009 は「あとから入れられる」だけで、消せるかを決めていない | 迷う（仕様の漏れの可能性。消せないままでよいか） | SPEC-009 |
| T-10 | `src/teachers/teachers.service.ts:141-143`（`updateMeetingUrl`）、`:225`（`issueMeeting`） | 確定面接日時が**過去の日時**でも「日時＋URL」の案内を送る（日時が過去かを見る分岐がない。serene の `issueMeeting` と同じ） | 迷う（分岐がない＝仕様の漏れの可能性。今のままでよいなら確認だけ） | SPEC-004 |
| T-11 | `src/jobs/jobs.service.ts:72-89` と `src/mail/mail.service.ts:46-49` の組み合わせ | `OPERATOR_NOTIFICATION_EMAILS` がなく管理者も0人のとき、メールは送らずに「成功」扱いになり、LINE だけ送れて「今週は送った」と記録される（LINE も失敗すれば、メールの「成功」で記録される）。管理者は起動時に必ず1人作られるので、ふつうは起きない | 迷う（起きないなら確認不要。H-02 の「1つでも送れたら記録」の数え方に、送り先0件のメールを入れるか） | SPEC-006、011 |

## Q-A への見解（決めはしない）

- SPEC-009 は「今までの応募は空のままで、管理画面では『未入力』と出し、あとから入れられる」。管理画面のどの画面か、の限定はない。生徒の一覧（`StudentsListPage.tsx:76-78`）の「—」は、この文言とは**合っていない**と読む。
- 06（3-4）は「管理画面：C1 のまま（空なら「未入力」、編集で入れられる）」と書いていて、設計の時点で「C1 は一覧も『未入力』と出す」と思い込んでいた可能性がある（一覧が「—」であることには触れていない）。implementer が 06 のとおり変えなかったのは、指示に沿った判断。
- C12 で `docs/screen-design.md` の生徒の一覧に「空（以前の応募）は『—』」と書いたので、人間が 1（一覧も「未入力」）を選んだときは、`StudentsListPage.tsx` の1行とあわせて画面設計書の1行も直す必要がある。
- 表示の文言の選び方は業務の判断なので、Q-A のとおり人間に確認するのがよいと考える。T-09（空に戻せない）も同じ質問に入れると、SPEC-009 の扱いを1回で決められる。

## 推測した点

1. R-01 の重さは `review-priority.md` の表（原則5は必須）に従った。ただし `runNotifications` の形は develop 由来で、06 3-2 で「そろえる」と承認された形でもある。直す範囲（teachers だけか、students もそろえるか）はマネージャーの判断に任せる。
2. 未テスト分岐の分類（技術的／業務的／迷う）は案。T-06・T-07 は「テストは不要」と考えたが、決めるのはマネージャー。
3. C1 の確かめは、改行コードと空白の違いを除いた差分（`git diff --ignore-cr-at-eol --ignore-space-change origin/develop HEAD`）で行い、develop が足した行（起点 271b8c2 から develop まで）と、C1 で消えた行の重なりを機械で出して1行ずつ見た。serene・develop の中身そのものの正しさは見ていない（指示の範囲）。
