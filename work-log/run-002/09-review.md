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

---
## 第2版（2回目のレビュー）

- レビューした版：作業ブランチ `nests-webapp-001/run-002` の HEAD 824aa81。対象は `git diff 7453a26 824aa81`（R-01・R-02 の対応 73b5cac と、テスト fb7cff6）
- T-08〜T-11 は人間に質問中なので対象外

### 確かめたこと

| 見たこと | 結果 |
| --- | --- |
| `npx jest` | 31ファイル・211件すべて成功 |
| `scripts/check-tests-unchanged.py`（基準 origin/develop） | 既存のテストの変更はありません |
| 同（基準 46e0e61） | 既存のテストの変更はありません |
| `npx eslint`（変更した spec・service） | 今回の変更ファイルは指摘なし。`students.controller.spec.ts` に prettier の指摘が1件あるが、今回の差分に含まれない既存のファイル（CRLF）で、この run では触っていない |

### R-01（原則5）：直っている

- `teachers.service.ts`・`students.service.ts` の `runNotifications` が、失敗した通知を**すべて** `logger.error` してから最初の失敗を投げる形になった。握りつぶしはなくなり、`JobsService` ともそろった。呼び出し元の `.catch`（ログに残して API は成功を返す）は変わっていない。
- 最初の失敗が2回ログに出る点（08 第2版の推測した点1）は許容できる。呼び出し元の文言は操作を示すので残す理由があり、害はない。
- 新しい指摘はなし。

### R-02：直っている

`docs/detailed-design.md:765` が `【面接URL登録】` になり、`notification-templates.ts:252` の文面と合った。

### B-13・B-14 の見送り（見解だけ。決めるのはマネージャー）

- B-13：理由は妥当と読む。`@IsUrl()` の既定が ftp を通すこと、`parseFieldErrors` が英語のメッセージをそのまま出すことは、どちらも画面の動きに関わる実在の理由で、「重複ではなく役割が違う」という説明に合う。直すなら DTO とメッセージの日本語化を含む別の変更になるので、この差し戻しの範囲外とするのも自然。
- B-14：理由は妥当と読む。push 前でも reviewer が見た SHA が変わるのに、得るものは数行の読みやすさだけ。balance-reviewer も「記録のみ」。

### T-01〜T-05 と R-01 のテストが分岐を確かめているか

| # | 結果 | 見たこと |
| --- | --- | --- |
| T-01 | 確かめている | `lineUserId: null` で、手入力（`updateMeetingUrl`）と発行（`issueMeeting`）の両方について、応募者 LINE が呼ばれず（`pushMessage` が not called）、日時＋URL のメールと運営グループ LINE が送られることを確かめている |
| T-02 | 確かめている | DTO：なし → 誤りなし、0・8・1.5・-1 → 誤り、1・2・7 → 誤りなし（境界を含む）。サービス：回数を渡すと `data` に入る、渡さないと `undefined`（今の値のまま）、存在しない ID で NotFound かつ `update` を呼ばない |
| T-03 | 確かめている | 確定面接日時（渡す／`null`／渡さない）、候補日（渡す／渡さない）、`resume` と日程の同時指定（`upsert` の create・update と日程と基本情報がそろって保存される）。`rest` の取り出しで落ちないことも見ている |
| T-04 | 確かめている | `2026-02-30` を含む候補日で BadRequest、かつ `update` を呼ばない |
| T-05 | 確かめている | 配列の宛先は、送られた `to` を全部集めるとそろう（1通にまとめるか1人ずつかには依らない）。0件は送らず、例外もなし。宛先 0 件の「成功」扱い自体は T-11（人間への質問）の領域で、ここでは「送らない」だけを固定している |
| R-01 | 確かめている | teachers は4経路（手入力・発行・応募作成・採用通知）、students は応募作成の1経路で、2つの失敗の**両方**が `logger.error` の引数に含まれることと、API は成功を返し、残りの通知が送られることを確かめている。ログの文言には依存せず、失敗の `Error` の同一性で見ているので、文言の変更に強い。最初の失敗は呼び出し元の `.catch` でも出るが、2つ目の失敗は新しいログでしか出ないため、このテストは R-01 の前の実装では失敗する（test-writer が実装を戻して5件の失敗を確かめたと報告している。私は再実行していない） |

テストの期待値は仕様・指摘から作られていて、実装の現在の戻り値を写したものはない。

### 指摘一覧（第2版）

なし（新しい必須・推奨・提案の指摘はない）。

軽い観察（指摘にしない）：`teachers.service.spec.ts` の先頭に `@nestjs/common` の import が2行になった（`BadRequestException, NotFoundException` の行と `Logger` の行）。eslint は通る。まとめるかは任意。

### 未テスト分岐の一覧（第2版）

- T-01〜T-05：解消（上の表）。
- T-06・T-07：変更なし（「テストは不要」の案のまま。マネージャーの判断）。
- T-08〜T-11：人間に質問中。変更なし。
- 新しく生じた未テスト分岐：なし。`runNotifications` の「失敗が0件」「1件」「2件以上」は、teachers・students のどちらも、既存のテスト（0・1件）と新しいテスト（2件）で通る。網羅率は今回計測していない（差分が小さく、コードを読んで確かめた）。

### 推測した点（第2版）

1. R-01 のテストが失敗の側で効くことは、test-writer の報告（07 第2版）を信じた。私は実装を戻す確かめをしていない。
2. 「最初の失敗が2回ログに出る」を許容できるとしたのは私の見解で、直すかを決めるのはマネージャー。

---
## 第3版（3回目のレビュー：SPEC-018〜021）

- レビューした版：作業ブランチ `nests-webapp-001/run-002` の HEAD 3048840。対象は `git diff 824aa81 3048840 -- . ':(exclude)work-log'`（8ファイル：`jobs.service.ts`、`teachers.service.ts`、2つの spec、管理画面2ファイル、設計書2ファイル）
- 読んだもの：05 の SPEC-018〜021、04 の Q-014〜Q-020、07 第3版と追記、08 第3版と追記、`approved-test-changes.txt`

### 確かめたこと

| 見たこと | 結果 |
| --- | --- |
| `npx prisma generate && npx jest` | 31ファイル・238件すべて成功 |
| `check-tests-unchanged.py`（基準 origin/develop、46e0e61、bacfcd0） | 3つとも「既存のテストの変更はありません」 |
| Q-018（`teachers.service.spec.ts`、承認済みで上のスクリプトの対象外） | `git diff origin/develop -- src/teachers/teachers.service.spec.ts` で消えた行は H-03 の import 1行（`import { NotFoundException }`）だけ。第3版の差分では、既存の部分への変更は最上位の `beforeEach` 先頭への `jest.useFakeTimers`（now=2026-10-20、Date 以外は偽にしない）の追記と、`afterEach`（`jest.useRealTimers()`）の新設の2か所だけ。既存の行・期待値は変わっていない。承認の範囲（時刻を固定する準備の追記だけ）どおり |
| 画面の目視（下に詳しく） | SPEC-018・019・020 すべて確かめた |

### 仕様どおりか

| 仕様 | 結果 | 見たこと |
| --- | --- | --- |
| SPEC-018 | 満たす | 一覧の `—` を「未入力」へ。画面で確認。`screen-design.md` も合わせて直っている |
| SPEC-019 | 満たす | 入っているとき「未入力」の option が `disabled`、空のときは選べる（画面で確認）。仕様は「選べないように」なので、disabled で出したまま（推測した点3）は範囲内 |
| SPEC-020 | 満たす | `updateMeetingUrl`：確定面接日時があって過去なら、`update`（保存）の前にエラー。ないときは何もしない（URL だけの案内のまま）。`issueMeeting`：`notify`（既定 true）のときだけ、保存と Google の予定の前に確認。`notify=false` は確認しない。判定は `getTime() < Date.now()` で、ちょうど今は過去でない。エラーは `BadRequestException` で、他の入力の誤りと同じ。通知まわりの `.catch` の形は変わっていない（原則5に合う） |
| SPEC-021 | 満たす | `MailService` は変えず、`JobsService` で送り先0人のとき `Promise.reject` を `allSettled` に入れる。LINE が成功すれば記録、両方失敗ならエラーで記録しない（既存の失敗の扱い・ログと同じ道）。`Promise.reject` は同じ式の中で `allSettled` に渡すので、未処理の拒否にはならない |

原則の面：責任の置き場所（原則1）は、日時の判定をサービスの private メソッド1か所にまとめ、2つの経路から呼んでいる（原則4。2か所で同じ意味の判定なので共通化は妥当）。作りすぎ・未使用のコードはない。エラー処理（原則5）の握りつぶしはない。

### 指摘一覧（第3版）

必須・推奨の指摘：なし。

提案（直さなくてよい。マネージャーの判断）：

| # | 場所 | 原則 | 重さ | 内容 |
| --- | --- | --- | --- | --- |
| R3-01 | `TeacherDetailPage.tsx` の確認ダイアログと、エラーの文 | 2 | 提案 | 画面で、確定面接日時が過去の応募で「URLを登録して通知」「Google Meet URL を発行して通知」を押すと、先に「応募者と運営に面接 URL を案内します。よろしいですか？」の確認が出て、OK のあとでエラーになる。エラーの文は「…日時を直してから面接URLを登録してください」で、発行のボタンから出たときも「登録」と出る。動きは仕様どおりで、実害は小さい。文言を「面接URLを登録・発行してください」にする程度の改善は任意 |
| R3-02 | `teachers.service.spec.ts` | 2 | 提案 | 時計を固定する `jest.useFakeTimers({ doNotFake: [...14項目] })` が、最上位の `beforeEach`（Q-018）と SPEC-020 の describe の中で、同じ内容で2か所に書かれている。最上位の準備が先に効いているので、内側は `jest.setSystemTime(now)` だけでも足りる見込み。承認済みの追記は最上位に限られ、内側はこの run で足したテストなので、直すなら test-writer の範囲。任意 |

### 画面の目視（SPEC-018・019・020）

implementer は DB と API を起動できなかったので、私が確かめた。やり方：`pg_ctlcluster 16 main start` で PostgreSQL 16 を起動し、検証用の DB `rv3` を作って `npx prisma migrate deploy`。環境変数は CI（`.github/workflows/ci.yml`）と同じ値で `nest start`（API、3000）と `vite`（管理画面、5173）を起動し、Playwright（`/opt/node-tools`）と `/usr/bin/google-chrome` で操作した。生徒2件（受講希望回数 3／空）と先生2件（確定面接日時が 2026-01-01＝過去／2027-06-01＝未来）を DB に入れた。確かめたあと、API・管理画面・PostgreSQL を止め、`rv3` は消した。リポジトリのファイルは変えていない（`git status` はきれい）。

| 確認 | 結果 |
| --- | --- |
| SPEC-018：生徒の一覧で、受講希望回数が空の行 | 「未入力」と出る。入っている行は「週3回」 |
| SPEC-019：入っている生徒（s1）の編集画面 | 選択肢の「未入力」が disabled で選べない。「週3回」が選ばれている |
| SPEC-019：空の生徒（s2）の編集画面 | 「未入力」が選ばれていて、選べる（disabled でない） |
| SPEC-020：過去の応募（t1）で「URLを登録して通知」 | 確認の OK のあと、画面に「確定面接日時が過去になっています。日時を直してから面接URLを登録してください」。DB の `meetingUrl` は空のまま（保存されない） |
| SPEC-020：t1 で「Google Meet URL を発行して通知」 | 同じ文が画面に出る（Google 連携は未設定の環境だが、その前に過去のエラーで止まる）。DB は変わらない |
| SPEC-020：未来の応募（t2）で「URLを登録して通知」 | エラーなし。「面接URLを登録し、応募者と運営グループへ通知しました」。DB に URL が入る（メール・LINE の設定はないが、通知の失敗は握りつぶさずログに出て、API は成功を返す既存の動き） |

目視できなかったもの：`notify: false` の API（画面からは使わない。単体テストで確かめ済み）、SPEC-021（月曜リマインドは画面がなく、単体テストで確かめ済み）、本物のメール・LINE・Google の送信。

### 未テスト分岐の一覧（第3版）

| # | 分岐 | 分類（案） | 内容 |
| --- | --- | --- | --- |
| U3-01 | SPEC-018 の一覧の「未入力」の出し分け | 技術的 | 管理画面にはテストの仕組みがない（run 全体の方針）。目視で確かめた |
| U3-02 | SPEC-019 の `disabled` の条件（`Boolean(data.desiredLessonsPerWeek)`） | 技術的 | 同上。目視で確かめた。保存直後に再取得されるまで保存前の値で判定される点（08 の推測した点4）は目視していないが、保存後は一覧へ戻る動きで実害はない見込み |
| U3-03 | API #8（`PATCH /teachers/:id`）で、確定面接日時を過去の日時に保存すること | 業務的 | SPEC-020 は案内を送るときだけがエラーの対象で、日時を過去にして保存する操作は対象外（05 に書かれていない）。仕様どおりで、過去の日時を保存してから案内を送ると、そのときエラーになる。保存の時点でも止めるかは仕様の外なので、必要なら人間に聞く（今回の差し戻しには含めない） |
| U3-04 | 時刻の比較で、日時の保存が UTC か現地かによる差 | 技術的 | `Date` どうしの比較のため、時刻帯の影響はない。コードを読んで確かめた。0ミリ秒・±1秒はテストにある |

業務的に迷う分岐は U3-03 の1件のみ（今回は人間への質問にしない案。マネージャーの判断）。網羅率は計測していない（差分が小さく、コードを読んで分岐を洗い出した）。SPEC-020 の分岐（過去／今／未来／日時なし、notify の true／false、Google／手入力）と SPEC-021 の分岐（0人2種：設定なし・区切りだけ、LINE 成功／失敗）は、07 の第3版のテストで通る。

### 推測した点（第3版のレビュー）

1. R3-01・R3-02 の重さ（提案）は私の見解。
2. U3-03 を「仕様の外」とした読みは、05 の SPEC-020 の文言（案内を送らずにエラー）から。
