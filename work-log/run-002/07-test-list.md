# テスト一覧（run-002：serene を develop に統合する）

- 基準：`05-spec.md`（確定した仕様）、`06-design.md` の第1版「4. テストの方針」「5. 既存のテストの扱い」と第2版（第2版が優先。B-09 で外したテストは書いていない）
- **テストのコミット（C4）：`46e0e61`**（作業ブランチ `nests-webapp-001/run-002`。push していない）。チェックのスクリプトの「この run で書いたテスト」の基準はこのコミット
- 期待値は仕様（05）と、承認された設計（06）の表から決めた。実装は見ていない（ケースの選びのために、今の実装の分岐は読んだ）
- 新しいテスト：37件（19件が今は失敗、18件は今も通る。理由は下の表）。既存のテスト 147件は、1件も変わらず全部通る

## テスト

層の呼び方は `docs/principles/06-testing.md` の表に合わせた。「今の結果」は C3 の時点（HEAD 7b022ef に、このコミットのテストだけを足した状態）の `npx jest` の結果。

### SPEC-004：確定面接日時があるとき、URL の手入力は「日時＋URL」の案内（`src/teachers/teachers.service.spec.ts` の `describe('updateMeetingUrl')` に追記）

| テスト名 | 層 | 仕様ID | 今の結果 |
| --- | --- | --- | --- |
| 確定面接日時がある応募に手入力した場合、応募者へ日時とURLのメールを送る | オーケストレーション | SPEC-004 | 失敗（今は URL だけのメール） |
| 同、URLだけのメールは送らない | 同 | SPEC-004 | 失敗 |
| 同、LINE連携済みなら応募者へ日時（`2026年10月21日(水) 14:00`）とURLをLINEで送る | 同 | SPEC-004 | 失敗 |
| 同、運営グループLINEへ「【面接URL発行】」（日時とURLを含む）の通知を送る | 同 | SPEC-004 | 失敗（今は「【面接URL登録】」） |
| 同、保存するのは meetingUrl だけで、meetingEventId は変えない | 同 | SPEC-004（06 の表） | 通る（今の動きのまま。後退を止める確かめ） |

### SPEC-005：確定面接日時がないとき、URL だけの案内（既存の3件で確かめ済み。追記は1件）

| テスト名 | 層 | 仕様ID | 今の結果 |
| --- | --- | --- | --- |
| 確定面接日時がない応募に手入力した場合、日時つきの案内メールは送らない | オーケストレーション | SPEC-005 | 通る（変更が要らない仕様。SPEC-004 の出し分けを足したあとも通ること） |

SPEC-005 の「`issueMeeting` は確定面接日時がないと BadRequestException」は、serene の既存テスト（`確定面接日時が未設定なら BadRequestException`）で確かめ済みのため、書いていない。

### SPEC-006：通知の失敗が、ほかの通知を止めない

3つの通知（応募者へのメール、応募者へのLINE、運営グループLINE）の1つを失敗させ、3つとも1回ずつ試みられ、API の戻り値は返る（例外にならない）ことを確かめる。`it.each` で3通り。

| テスト名（`%s` は失敗させる通知） | 層 | 仕様ID | ファイル | 今の結果 |
| --- | --- | --- | --- | --- |
| 確定面接日時あり・手入力：応募者へのLINEが失敗しても、ほかの通知も送られ、結果は返る | オーケストレーション | SPEC-006 | `teachers.service.spec.ts`（`updateMeetingUrl`） | 失敗 |
| 同：メールが失敗しても、… | 同 | SPEC-006 | 同 | 失敗（今は日時つきのメールを呼ばない） |
| 同：運営グループLINEが失敗しても、… | 同 | SPEC-006 | 同 | 失敗（同上） |
| 確定面接日時なし・手入力（URL だけの案内）：応募者へのLINEが失敗しても、… | 同 | SPEC-006 | 同 | 通る（今も並べて送っている。変更後も通ること） |
| 同：メールが失敗しても、… | 同 | SPEC-006 | 同 | 通る（同上） |
| 同：運営グループLINEが失敗しても、… | 同 | SPEC-006 | 同 | 通る（同上） |
| `issueMeeting`：応募者へのLINEが失敗しても、… | 同 | SPEC-006 | 同（`issueMeeting` の `通知の失敗の扱い`） | 失敗（今は順に送るので、メールのあとで止まる） |
| 同：メールが失敗しても、… | 同 | SPEC-006 | 同 | 失敗（今はメールが失敗すると LINE を送らない） |
| 同：運営グループLINEが失敗しても、… | 同 | SPEC-006 | 同 | 通る（最後に送るので、今も残りは送れている） |

月曜リマインド（`src/jobs/jobs.service.spec.ts` に追記。設計 H-02 確定の案1）：

| テスト名 | 層 | 仕様ID | 今の結果 |
| --- | --- | --- | --- |
| 運営LINEが失敗しても、メールは送り、今週は送ったと記録する（`notified: true`、`upsert` が1回） | オーケストレーション | SPEC-006 | 失敗（今は LINE が失敗するとそこで止まる） |
| メールが失敗しても、運営LINEは送り、今週は送ったと記録する | 同 | SPEC-006 | 失敗（今はメールの失敗で例外、記録しない） |
| LINEもメールも失敗した場合、エラーになり、記録しない | 同 | SPEC-006 | 通る（今も LINE の失敗で例外・記録なし。変更後も通ること） |

### SPEC-007：履歴書 URL は任意（`src/teachers/dto/create-teacher.dto.spec.ts`、新規）

| テスト名 | 層 | 仕様ID | 今の結果 |
| --- | --- | --- | --- |
| 履歴書URLがなくても、応募として受け付ける | APIの入力チェック（DTO） | SPEC-007 | 通る（C1 で `@IsOptional()` になっている。変更が要らない仕様） |

（06 第2版の 4 のとおり、「URL の形でなければ誤り」と、service が `resumeUrl` を素通しする確かめは書いていない。）

### SPEC-009：受講希望回数は必須、1〜7（`src/students/dto/create-student.dto.spec.ts`、新規）

| テスト名 | 層 | 仕様ID | 今の結果 |
| --- | --- | --- | --- |
| 受講希望回数がない場合、誤りになる | APIの入力チェック（DTO） | SPEC-009 | 通る（C1 で入った serene の DTO のまま。変更が要らない仕様） |
| 受講希望回数が 0／8／1.5／-1 の場合、誤りになる（`it.each` 4件） | 同 | SPEC-009 | 通る |
| 受講希望回数が 1／2／7 の場合、誤りにならない（`it.each` 3件） | 同 | SPEC-009 | 通る |

### SPEC-010：確認メールに受講希望回数を載せる

| テスト名 | 層 | 仕様ID | ファイル | 今の結果 |
| --- | --- | --- | --- | --- |
| 受講希望回数が 1／3／7 の場合、本文に「受講希望回数: 週N回」を含む（`it.each` 3件） | 計算の単体テスト | SPEC-010 | `src/notification/notification-templates.spec.ts`（`buildStudentApplicationConfirmationBody` に追記） | 失敗（3件） |
| 受講希望回数が null／undefined の場合、受講希望回数の行を含めない（`it.each` 2件） | 計算の単体テスト | SPEC-009、010（今までの応募は空のまま） | 同 | 通る（今も行を出さない。変更後も通ること） |
| 受講希望回数を渡した場合、本文に「受講希望回数: 週3回」を含む（`sendStudentApplicationConfirmation('suzuki@example.com', 3)`） | 下位のオーケストレーション | SPEC-010 | `src/mail/mail.service.spec.ts` | 失敗 |
| 応募を作成した場合、確認メールをメールアドレスと受講希望回数で送る（`('suzuki@example.com', 5)`） | オーケストレーション | SPEC-010 | `src/students/students.service.confirmation-mail.spec.ts`（新規） | 失敗 |
| 運営LINEが失敗した場合も、確認メールは受講希望回数つきで送る | 同 | SPEC-006 の考え方（develop #26）、SPEC-010 | 同 | 失敗 |

`src/students/students.service.spec.ts` の既存の2件の期待値の変更（H-01 承認済み）は、06 のとおり C5（implementer）が行う。私は触っていない。上の新しいファイルは、その期待の形（`(メール, 受講希望回数)`）を、既存のテストとは別に確かめる（C5 の変更の前にも失敗する）。

### SPEC-012：確定面接日時がある応募者は、月曜リマインドの対象に入れない（`src/jobs/jobs.service.spec.ts` に追記）

| テスト名 | 層 | 仕様ID | 今の結果 |
| --- | --- | --- | --- |
| 確定面接日時がある応募者は、リマインドの対象に入れず、人数にも数えない（確定済み1人＋未確定1人 → `applicantCount: 1`、`upsert` の `create` も 1） | オーケストレーション | SPEC-012 | 失敗（今は2人と数える） |
| 対象が全員確定済みの週は、通知せず記録もしない（`notified: false`、`applicantCount: 0`、LINE・メール・`upsert` なし） | 同 | SPEC-012 | 失敗 |

### 既存のテストで確かめ済み（新しいテストは書いていない）

| 仕様ID | どこで |
| --- | --- |
| SPEC-001・002 | C1 で入る serene のテスト（`jobs.service.spec.ts`、`google-meet.service.spec.ts`、`interview-calendar.spec.ts`、`cron-secret.guard.spec.ts`、`update-teacher.dto.spec.ts`、`teachers.service.spec.ts` の serene 分）と、develop の既存のテスト。runner が全件を回す |
| SPEC-005 | `teachers.service.spec.ts` の `updateMeetingUrl` の既存3件（URL だけの案内）、`issueMeeting` の「確定面接日時が未設定なら BadRequestException」 |
| SPEC-011 | `jobs.service.spec.ts` の既存「OPERATOR_NOTIFICATION_EMAILS があればその宛先へメールする」と、1件目（設定なしで管理者全員） |
| SPEC-013 | コードの変更なし（05：デプロイの成功は終わりの条件に入れない） |
| SPEC-015 | `mail.service.from.spec.ts`（C2 で変更済み。今は通る） |

### テストを書かないもの（画面。テストの道具がないので、確かめ方を書く）

画面（`apps/admin`、`apps/public`）には、テストの道具を入れていない（`docs/framework/nestjs-prisma.md`）。次の確かめ方を、implementer（C5 以降）が 08 に結果を書き、reviewer が見る。

| 仕様ID | 確かめ方 |
| --- | --- |
| SPEC-003（面接 URL の登録欄を1つに） | (1) `npm run build:admin` が通る。(2) `apps/admin/src/pages/TeacherDetailPage.tsx` で、見出し「面接 URL の登録と通知」が1つだけ（`grep -c "面接 URL の登録と通知"` が 1）。旧い2つの見出し「Google Meet URL の登録」「面接URL（Google Meet）の発行と通知」が残っていない（`grep -c` が 0）。URL の入力欄（`<input`）が1つだけ（serene の `manualMeetingUrl` の状態が消えている：`grep -c manualMeetingUrl` が 0）。(3) 起動して詳細画面を開く。確定面接日時があるとき：説明文に日時、「Google Meet URL を発行して通知」ボタンと、URL の入力欄＋「URL を登録して通知」の両方が出る。確定面接日時がないとき：説明文は「URL だけを案内します」の趣旨、発行ボタンは出ず、編集画面へのリンクが出る。確認のダイアログは1種類（出し分けない。06 第2版 3-1）。「API を呼ぶ先」は、手入力が `PATCH …/meeting-url`、発行が `POST …/meeting`（`grep -n "meeting-url\|/meeting" TeacherDetailPage.tsx`） |
| SPEC-007（履歴書 URL の任意の欄） | `npm run build:public` が通る。`apps/public/app/apply/teacher/page.tsx` に `type="url"` の「履歴書 URL」の欄があり、空なら送らない（`grep -n "type=\"url\"\|resumeUrl"`）。履歴書フォームの必須の欄が今のまま必須（`git diff` で `required` の行が変わっていないこと） |
| SPEC-008（フォームの並びと完了画面） | 同じ page.tsx で、行番号の順に「履歴書」（フォーム入力）→「履歴書 URL」→「面接候補日（任意）」→ 送信ボタンになっている（`grep -n "履歴書\|面接候補日\|type=\"submit\"" page.tsx` の行番号）。完了画面 `apps/public/app/apply/teacher/complete/page.tsx` に、メールアドレス・LINE 登録のボタン・面接候補日の表示がある（`grep -n "line-link\|interviewCandidateDates\|email"`）。起動して応募を送り、完了画面を目視する |
| SPEC-009（管理画面の「未入力」） | 変えない（C1 のまま）。`apps/admin` の生徒の一覧・編集で、`desiredLessonsPerWeek` が空のとき「未入力」と出ること（`grep -n "未入力" apps/admin/src/pages/`） |
| SPEC-014（文言4か所） | reviewer が `grep` で確かめる（06 の 4 のとおり） |

## 実装前に失敗することの確認

- 実行したコマンド：`cd /home/user/nests-webapp-001 && npx jest`（HEAD 7b022ef に、C4 のテストを足した状態。実装は C1〜C3 のまま）。型：`npx tsc --noEmit -p tsconfig.json`（`src/` と `test/` の行だけ見た）。リント：`npx eslint <追加・変更した7ファイル>`（`--fix` なし）、`npx prettier --check`
- 結果：
  - jest：28ファイル・184件のうち、**19件失敗、165件成功**。成功 165 は、既存 147 件（1件も変わらず全部通る）と、新しいテスト 18 件。
  - 失敗した 19 件は、すべて新しいテストで、理由は「実装がまだ仕様どおりでない」（期待した引数・本文・呼び出し回数が違う、または例外で止まる）。テストの書き間違いで落ちたものはない（メッセージを1件ずつ見た）。内訳：SPEC-004 が 4、SPEC-006 が teachers 5 ＋ jobs 2、SPEC-010 が 6（templates 3、mail 1、students 2）、SPEC-012 が 2。
  - 最初から通った新しいテスト 18 件の理由：「変更が要らない仕様の確かめ」（SPEC-005 の1件、SPEC-007 の1件、SPEC-009 の DTO 8件。C1 の serene の DTO がすでに仕様どおり）、または「今の動きがすでに同じで、変更後も通ることを確かめる後退止め」（SPEC-006 の URL だけの案内の3件、運営LINEの失敗 1件（`issueMeeting`）、両方失敗の1件（jobs）、SPEC-004 の `meetingEventId` 1件、`null`/`undefined` の2件）。
  - 型：新しいテストが原因の型の誤りは、**実装で関数の形が変わる3か所だけ**。`mail.service.spec.ts(94)` と `notification-templates.spec.ts(95, 107)` の「`Expected 1 arguments, but got 2`（TS2554）」。`sendStudentApplicationConfirmation` と `buildStudentApplicationConfirmationBody` に引数 `desiredLessonsPerWeek?: number | null` を足す（06「入口の応答の形と、関数の形」）と消える。ほかの新しいテストの型は通る。
  - 型の既存の誤り（私のテストが原因ではない）：`auth.service.spec.ts`（142）、`dev-seed.service.spec.ts`（47、61、71、81、91）に加えて、**`src/students/students.service.spec.ts` の64行目と86行目**（`service.create({…})` の引数に `desiredLessonsPerWeek` がない：TS2345。C1 のマージで DTO が必須になったため）。後者は `docs/framework/nestjs-prisma.md` に書かれていない。H-01 で C5 が同じ2件を変えるときに、引数に `desiredLessonsPerWeek` を足せば消える（マネージャーに知らせる）。
  - リント・整形：追加・変更した7ファイルは `eslint`・`prettier --check` ともに指摘なし。

### 既存のテストを変えていないことの確認

- `python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 origin/develop`（`/home/user/agents-dev-team` で実行）：「既存のテストの変更はありません」。
- `python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 46e0e61`：「既存のテストの変更はありません」。
- Bash（Python）で `teachers.service.spec.ts`・`jobs.service.spec.ts`・`notification-templates.spec.ts`・`mail.service.spec.ts` に追記した（hook を通らない）。そのため、`git diff HEAD~1 HEAD -- <4ファイル>` の消えた行（`^-`）が 0 行であることも確かめた。`teachers.service.spec.ts` は承認済みのファイル（H-03）のため、スクリプトは見ない。消えた行が 0 であることを、上の `git diff` で別に確かめた。

## 期待値を決められなかったケース

なし。

## テストを書かなかったもの（06 第2版の B-09 と、私の判断）

| 内容 | 理由 |
| --- | --- |
| `findWeeklyInterviews` が確定済みも返す（SPEC-012 の画面側） | 06 第2版 4 で外した（変えない動き） |
| SPEC-007 の「URL の形でなければ誤り」「service が `resumeUrl` を素通し」 | 同上（`@IsUrl()` そのもの、素通し） |
| 確認のダイアログの出し分け | 同上（出し分けない） |
| アーキテクチャテスト | 06 第2版 B-01 で作らない |
| 生徒の更新（PUT）で受講希望回数を「あとから入れられる」（SPEC-009 の後半） | 06 に項目がない。C1 の serene の動き（`UpdateStudentApplicationDto` で任意・1〜7）のまま変えない。必要ならマネージャーが判断して追加を依頼してください |
| e2e（`test/*.e2e-spec.ts`） | 06 に項目がない。DB が要る既存の e2e は CI で回る。この run の仕様は DB の形を変えない（D-2・D-3） |

## 推測した点

1. 本文の行の形「受講希望回数: 週N回」は、05 にはなく、06（承認済み）の設計の表（運営 LINE の書き方にそろえる）から取った。05 の SPEC-010 は「受講希望回数を載せる」だけ。
2. SPEC-006 の「両方失敗したときに投げるエラー」は、05・06 とも「最初の失敗をそのまま投げる」としか決めておらず、どちらが「最初」かは決まっていない。テストは「`送信失敗` を含むエラーが投げられ、記録されない」までにした（LINE のエラーでもメールのエラーでも通る）。
3. SPEC-012 のテストは、`JobsService` が共通の検索の結果から確定面接日時のある応募者を**除く**設計（06 の 3-5）を前提に、`prisma.teacherApplication.findMany` のモックが確定済みの応募者も返す形にしている。DB の検索の条件（`where`）で除く実装にすると、このテストは失敗する。
4. 新しいテストは、ほかのテストへ影響が出ないように、失敗を作るモック（`mockRejectedValueOnce`）が呼ばれないまま残らないよう、`afterEach` で通知のモックを成功の状態に戻している（呼ばれないまま残ると、次のテストが落ちる。実際に1度落ちたので直した）。既存のテストの書き方（`jest.clearAllMocks()` だけ）では、これが起きる。
5. 層の分け方：サービスのテスト（`PrismaService` などをモック）は「オーケストレーションのテスト」、DTO の検証は「APIテスト（入力チェック）」の層とした。`06-testing.md` の表に「DTO の入力チェック」の行はないので、近い層に入れた。
6. 「確定面接日時なしの手入力」の3件（SPEC-006）と、`issueMeeting` の運営LINE失敗の1件は、今の実装でも通る。「仕様を確認する」目的で入れた（SPEC-006 の「URL だけの案内（SPEC-005）でも同じ」を確かめる）。
