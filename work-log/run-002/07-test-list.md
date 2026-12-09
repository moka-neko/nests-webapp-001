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

---
## 第2版（差し戻し理由：レビューの未テストの分岐 T-01〜T-05、R-01）

- 差し戻し1回目。基準：`09-review.md` の T-01〜T-05（技術的な未テストの分岐）、`08-implementation-report.md` 第2版の「test-writer への情報（R-01 のテストの観点）」、`05-spec.md`
- **テストのコミット（第2版）：`fb7cff6`**（作業ブランチ `nests-webapp-001/run-002`。push していない）。第1版のコミット `46e0e61` は、チェックのスクリプトの基準として変わらない
- 新しいテスト：27件（teachers 13、mail 2、生徒 DTO 8、生徒 service 4）。実装の変更はない。いずれも今の実装（HEAD 73b5cac）で通る（理由は下の「実装前の状態の確認」）
- 期待値は仕様（05）と承認済みの設計（06）、`UpdateTeacherApplicationDto` の説明文などの仕様の文から決めた。実装から値を作っていない
- T-06・T-07 は不要（reviewer の見解）。T-08〜T-11 は人間に質問中なので書いていない

### T-01：応募者が LINE 未連携のときの面接の案内（SPEC-004）（`src/teachers/teachers.service.spec.ts`、追記）

| テスト名 | 層 | 仕様ID |
| --- | --- | --- |
| 手入力した場合、応募者へのLINEは送らず、日時とURLのメールと運営グループLINEは送る | オーケストレーション | SPEC-004 |
| 面接URLを発行した場合、応募者へのLINEは送らず、日時とURLのメールと運営グループLINEは送る | 同 | SPEC-004 |

### T-02：生徒の更新で受講希望回数をあとから入れられる（SPEC-009）

| テスト名 | 層 | 仕様ID | ファイル |
| --- | --- | --- | --- |
| 受講希望回数がない場合、誤りにならない（今の値のまま） | APIの入力チェック（DTO） | SPEC-009 | `src/students/dto/update-student.dto.spec.ts`（新規） |
| 受講希望回数が 0／8／1.5／-1 の場合、誤りになる（`it.each` 4件） | 同 | SPEC-009 | 同 |
| 受講希望回数が 1／2／7 の場合、誤りにならない（`it.each` 3件） | 同 | SPEC-009 | 同 |
| 受講希望回数が空の応募に回数を渡した場合、その回数を保存して返す | オーケストレーション | SPEC-009 | `src/students/students.service.update.spec.ts`（新規） |
| 受講希望回数を渡さなかった場合、受講希望回数は変えない | 同 | SPEC-009 | 同 |
| 存在しないIDに受講希望回数を渡した場合、NotFoundException で保存しない | 同 | SPEC-009 | 同 |

### T-03・T-04：先生の更新（API #8）での面接日程と履歴書の保存（SPEC-001・002）（`teachers.service.spec.ts`、追記）

| テスト名 | 層 | 仕様ID |
| --- | --- | --- |
| 確定面接日時を渡した場合、その日時を保存する | オーケストレーション | SPEC-002 |
| 確定面接日時に null を渡した場合、確定面接日時を空に戻す（DTO の説明「null でクリアする」） | 同 | SPEC-002 |
| 確定面接日時を渡さなかった場合、確定面接日時は変えない | 同 | SPEC-002 |
| 面接候補日を渡した場合、その日付を保存する | 同 | SPEC-002 |
| 面接候補日を渡さなかった場合、面接候補日は変えない | 同 | SPEC-002 |
| 面接候補日に存在しない日付（2026-02-30）が含まれる場合、BadRequestException で保存しない（T-04） | 同 | SPEC-002 |
| 履歴書と面接日程を一緒に渡した場合、履歴書も面接日程もあわせて保存する（統合で両方が残ること） | 同 | SPEC-001、002 |

### T-05：メールの宛先が配列・0件（SPEC-011）（`src/mail/mail.service.spec.ts`、追記）

| テスト名 | 層 | 仕様ID |
| --- | --- | --- |
| 宛先が配列の場合、配列のすべてのアドレスへ送る（送った `to` を分けて、2つのアドレスがそろうこと。つなぎ方は問わない） | 下位のオーケストレーション | SPEC-011 |
| 宛先が0件の配列の場合、送信せず、エラーにもならない（メールは設定済みにして、設定なしのスキップと区別） | 同 | SPEC-011 |

### R-01：通知が2つ以上失敗したとき、失敗をすべてログに残す（SPEC-006、原則5）

どれも、失敗させた通知のエラー（個別の `Error` オブジェクト）が `Logger.prototype.error` に渡されていること、API は例外にならず結果を返すこと、残りの通知が送られることを確かめる。ログの文言には依存しない（呼び出し元のログと数がずれないように、「渡された値に含まれる」で確かめる）。

| テスト名 | 層 | 仕様ID | ファイル |
| --- | --- | --- | --- |
| 手入力で運営グループLINEと応募者LINEが失敗した場合、両方の失敗をログに残し、結果は返り、メールも送られる | オーケストレーション | SPEC-006、原則5 | `teachers.service.spec.ts`（追記） |
| 面接URLの発行でメールと応募者LINEが失敗した場合、……運営グループLINEも送られる | 同 | 同 | 同 |
| 応募の作成で運営グループLINEと確認メールが両方失敗した場合、両方の失敗をログに残し、応募は作成される | 同 | 同 | 同 |
| 採用の通知でメールと応募者LINEが両方失敗した場合、両方の失敗をログに残し、ステータスの更新結果は返る | 同 | 同 | 同 |
| 運営LINEと確認メールが両方失敗した場合、両方の失敗をログに残し、応募は作成される（両方が1回ずつ試みられる） | 同 | 同 | `src/students/students.service.notification-failure.spec.ts`（新規） |

失敗させる通知の組み合わせは、「2つ目以降」の失敗（旧い実装でログに残らなかった側）が入るように選んだ（投げられる最初の失敗とは別の通知が、1つ以上入る）。

### 実装前の状態の確認

- 実行したコマンド：`cd /home/user/nests-webapp-001 && npx jest`（HEAD 73b5cac に、第2版のテストだけを足した状態）
- 結果：**31ファイル・211件すべて成功**（184 件 + 新しいテスト 27 件）。今の実装で通るのは、T-01〜T-05 が「変更のない分岐の確かめ」で、R-01 は implementer が直したあとだから（差し戻しの指示のとおり）。
- 確かめたテストが実際に効くか：R-01 を直す前の実装（`6511cb4` の `teachers.service.ts`・`students.service.ts`）に一時的に戻して、同じテストを回した。**R-01 の5件が失敗**（teachers 4、students 1。2つ目以降の失敗がログに残らないため）、ほかは通る。確かめたあと、実装は元に戻した（`git status` に実装の変更なし）。
- 型：`npx tsc --noEmit -p tsconfig.json`（`src/`・`test/` の行）は、`auth.service.spec.ts(142)`・`dev-seed.service.spec.ts`（47、61、71、81、91）の既存分だけ。新しい誤りなし
- リント・整形：足した5ファイル（`teachers.service.spec.ts`、`mail.service.spec.ts`、新規の3ファイル）は `npx eslint`・`npx prettier --check` とも指摘なし（`--fix` なし）
- 既存のテストを変えていないことの確認：`python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 46e0e61` と `… origin/develop`（`/home/user/agents-dev-team` で実行）：どちらも「既存のテストの変更はありません」。`teachers.service.spec.ts`・`mail.service.spec.ts` は Edit ではなく Bash（Python）で追記したため、`git diff HEAD~1 HEAD` の消えた行（`^-`）が 0 行であることも確かめた（`teachers.service.spec.ts` は承認済みのファイルでスクリプトが見ないため）。`students.service.spec.ts` は触っていない（CRLF のため、生徒の新しいテストは新規ファイルにした）

### 期待値を決められなかったケース（第2版）

なし。

### 推測した点（第2版）

1. T-03 の「確定面接日時を空に戻す」は `null` で確かめた。`update-teacher.dto.ts` の説明は「null でクリアする」で、DTO（`@IsISO8601()`）は空文字を通さない。reviewer の記述にある「空文字」は、service の型（`string | null`）では通るが、API の入口では 400 になるため、書いていない。
2. T-03 の面接候補日は、重複・順不同の入力で並べ替えや重複除去を確かめていない。05・06 に決めがなく（DTO 側で `@ArrayUnique()` が重複を断る）、並びは実装の内部の扱いと考えたため。入力は日付順・重複なしにした。
3. T-05 は「宛先が配列のとき、1通にまとめるか1人ずつ送るか」を決めていない（05 の SPEC-011 は「管理者全員にメールを送る」まで）。送られた `to` の全アドレスをまとめて、2つがそろうことだけ確かめた。
4. R-01 のログは、`Logger.prototype.error` のスパイで受けた引数に、失敗させた `Error` オブジェクトが含まれることで確かめた（`runNotifications` のログの文言 `Failed to send notification` には依存しない）。最初の失敗は呼び出し元の `.catch` のログにも出るので、「失敗の数と同じ回数」では数えていない。
5. 層の分け方は第1版の推測した点5と同じ（サービスのテスト＝オーケストレーション、DTO の検証＝APIテスト（入力チェック）の層）。

### 使ってみて分かったこと

- Nest の `Logger` は、クラスごとのインスタンスでも `Logger.prototype.error` のスパイで受けられる（`jest.spyOn(Logger.prototype, 'error').mockImplementation()`）。`jest.clearAllMocks()` では戻らないので、`afterEach` で `mockRestore()` する。

---
## 第3版（SPEC-018〜021 の追加）

- 基準：`05-spec.md` 末尾「手順9のあとに追加」（SPEC-018〜021）、`04-questions.md` の Q-014〜Q-017 の回答、`09-review.md` の T-08〜T-11（コードの場所）
- **テストのコミット（第3版）：`bacfcd0`**（作業ブランチ `nests-webapp-001/run-002`。push していない）。第1版 `46e0e61`・第2版 `fb7cff6` は変わらない
- 新しいテスト：21件（teachers 15、jobs 6）。**16件が今は失敗**、5件は今も通る（理由は下の表）。既存のテスト 211件は1件も変えていない。ただし**実装が SPEC-020 を満たすと、既存のテスト19件が日付の古さで失敗する**（下の「既存のテストへの影響」。人間への確認が要る）
- 期待値は 05 の SPEC と 04 の回答から決めた。エラーの文言は確かめていない（400 であることと、通知を送らないこと・保存しないことだけ）

### SPEC-020：確定面接日時が今より過去なら、「日時＋URL」の案内を送らずにエラー（`src/teachers/teachers.service.spec.ts`、末尾に `describe('確定面接日時が今より過去の場合の面接の案内（SPEC-020）')` を追記）

今の時刻は `jest.useFakeTimers({ now: 2026-12-09T03:00:00Z })` で固定（`Date` だけを偽の時計にし、`setTimeout` などは本物のまま）。揺れない。

| テスト名 | 層 | 仕様ID | 今の結果 |
| --- | --- | --- | --- |
| （手入力）確定面接日時が今より過去の場合、BadRequestException になる | オーケストレーション | SPEC-020 | 失敗 |
| （手入力）過去の場合、通知を1つも送らない（応募者LINE・運営LINE・日時つきメール・URLだけのメールのどれも） | 同 | SPEC-020 | 失敗 |
| （手入力）過去の場合、面接URLを保存しない（`update` を呼ばない） | 同 | SPEC-020 | 失敗 |
| （手入力）今より1秒前の場合、BadRequestException になる（境界） | 同 | SPEC-020 | 失敗 |
| （手入力）今より1秒先の場合、エラーにならず、日時とURLのメールを送る（境界） | 同 | SPEC-020 | 通る（今も送る。後退を止める確かめ） |
| （手入力）確定面接日時がない場合、エラーにならず、URLだけのメールを送る（SPEC-005 のまま） | 同 | SPEC-020、SPEC-005 | 通る（「ない」を過去と取り違える後退を止める） |
| （発行 POST …/meeting）URLを手入力する／Google Meet で発行する、どちらの場合も、過去なら BadRequestException になる（`it.each` 2件） | 同 | SPEC-020 | 失敗（2件） |
| 同、どちらの場合も、過去なら通知を1つも送らない（`it.each` 2件） | 同 | SPEC-020 | 失敗（2件） |
| 同、どちらの場合も、過去なら面接URLを保存しない（`it.each` 2件） | 同 | SPEC-020 | 失敗（2件） |
| （発行）Google Meet で発行する場合、過去なら Google の予定を作らない（`createOrUpdateMeeting` を呼ばない） | 同 | SPEC-020（推測した点2） | 失敗 |
| （発行）今より1秒前の場合、BadRequestException になる（境界） | 同 | SPEC-020 | 失敗 |
| （発行）今より1秒先の場合、エラーにならず、日時とURLのメールを送る（境界） | 同 | SPEC-020 | 通る（後退を止める確かめ） |

### SPEC-021：月曜リマインドで、メールの送り先が0人のとき（`src/jobs/jobs.service.spec.ts`、末尾に `describe('メールの送り先が0人の場合（SPEC-021、SPEC-006）')` を追記）

送り先が0人になる設定を2通りにした（`it.each`）：`OPERATOR_NOTIFICATION_EMAILS` がなく管理者も0人／`OPERATOR_NOTIFICATION_EMAILS` が区切り（` , `）だけで管理者も0人。ログは `Logger.prototype.error` のスパイで見る（文言には依存しない）。判断は JobsService の側で行う前提で、`MailService` はモックのまま（`mail.service` の T-05 のテストは変えていない）。

| テスト名 | 層 | 仕様ID | 今の結果 |
| --- | --- | --- | --- |
| 送り先が0人の場合、運営LINEが送れても、メールは送れなかった扱いでエラーのログが残る（2件） | オーケストレーション | SPEC-021 | 失敗（2件。今はログが残らない） |
| 送り先が0人の場合、運営LINEが送れていれば、今週は送ったと記録する（2件） | 同 | SPEC-021、SPEC-006（H-02） | 通る（今も記録する。後退を止める確かめ） |
| 送り先が0人の場合、運営LINEも失敗したら、エラーになり、記録しない（2件） | 同 | SPEC-021、SPEC-006 | 失敗（2件。今はメールが「成功」扱いで記録される） |

### SPEC-018・019：画面。テストの道具がないので、確かめ方だけを書く（`docs/framework/nestjs-prisma.md` の「画面：なし」のとおり）

実装のあとに、reviewer か implementer が次を行い、結果を記録する。

**SPEC-018（一覧）** 対象：`apps/admin/src/pages/StudentsListPage.tsx`
- grep：`grep -n "受講希望\|desiredLessonsPerWeek\|—\|未入力" apps/admin/src/pages/StudentsListPage.tsx` で、受講希望回数の列の空の表示が「未入力」で、「—」が残っていない（今は 76〜78 行目に `'—'`）
- grep：`grep -n "空（以前の応募）" docs/screen-design.md` の文言が「—」ではなく「未入力」になっている（今は 618 行目。C12 で書いた箇所。画面設計書は仕様と食い違わせない）
- ビルド：`npm run build:admin`（中で `tsc -b`）が通る
- 目視：生徒の一覧で、受講希望回数が空の応募の行に「未入力」、入っている行に「週N回」と出る（編集画面の表示とそろっている）

**SPEC-019（編集）** 対象：`apps/admin/src/pages/StudentEditPage.tsx`
- grep：`grep -n "未入力" apps/admin/src/pages/StudentEditPage.tsx`。選択肢の「未入力」が、受講希望回数が入っているときは選べない書き方（`disabled`、または選択肢に出さない）になっている。空のときは今のとおり出ている
- ビルド：`npm run build:admin` が通る
- 目視（3通り）：
  1. 受講希望回数が空の応募の編集画面：「未入力」が選ばれていて、「週1〜7回」を選んで保存できる
  2. すでに入っている応募の編集画面：「未入力」を選べない（選択肢の灰色表示、または出ない）。「週1〜7回」は選べる。保存して開き直すと、選んだ値になっている
  3. 受講希望回数が空の応募を、受講希望回数をいじらずに保存しても、エラーにならず、空のまま（保存できたように見えて値が変わらない、という誤解の起きる経路が残っていない）
- API：`PUT /api/v1/students/applications/:id` が受講希望回数なしのリクエストを受けて今の値を変えないこと自体は、第2版の `update-student.dto.spec.ts`・`students.service.update.spec.ts`（T-02）で確かめ済み

### 既存のテストへの影響（人間への確認が必要）

**SPEC-020 を満たす実装を入れると、既存のテスト19件が失敗する。** 原因は、既存のテストの確定面接日時が `2026-10-21T05:00:00Z` に固定されていて、今の時刻（2026-12-09）より過去になるため（実装が過去の日時を 400 にするため）。期待値（仕様）は変わっていないが、「テストの前提の日付が古くなった」ためのもので、テストを通すには既存のテストの変更が要る。**勝手に変えていない**。

失敗する既存のテスト（`src/teachers/teachers.service.spec.ts`。一時的に SPEC-020 を満たす最小の実装を入れて確かめた。確かめたあと、実装は元に戻した）：
- `updateMeetingUrl › 確定面接日時がある応募に手入力した場合（SPEC-004）`：8件
- `issueMeeting`：7件（Google Meet の URL 発行、手動URL、notify=false、Google 連携未設定、通知の失敗の扱い 3件）
- `応募者がLINE未連携の場合の面接の案内（SPEC-004）`：2件
- `通知が2つ以上失敗した場合（SPEC-006、原則5）`：手入力・面接URLの発行の2件

（内訳：8 + 7 + 2 + 2 = 19）

**直し方の案（人間の許可が出たら）**：`teachers.service.spec.ts` の最上位の `beforeEach` と `afterEach` に、今の時刻を `2026-10-20` に固定する2か所（`jest.useFakeTimers({ now: …, doNotFake: [Date 以外] })` と `jest.useRealTimers()`）を足す。期待値・fixtures・各テストの本文は変えない。この案を、コピーしたファイルで試し、`teachers.service.spec.ts` の既存・新規あわせて67件がすべて通ることを確かめた（コピーは消した）。別の案：fixtures の日付を「今から先の日」にする（変更する行が多い）。
この案は、今の実装（過去を見ない）でも通るので、直す順番は実装の前でも後でもよい。

### 期待値を決められなかったケース（第3版）

1. **`POST …/meeting`（issueMeeting）で `notify: false`（通知しない）のとき、確定面接日時が過去ならエラーにするか**：SPEC-020 は「案内を送らずにエラー」。通知しない指定のときは、案内は元から送らないので、エラーにするかが 05 から決められない。テストを書いていない。
2. **確定面接日時がちょうど「今」（差が0ミリ秒）のとき**：「今より過去」の文言どおりなら過去ではない（エラーにならない）と読めるが、05・04 に境界の決めはない。1秒前（エラー）・1秒先（エラーにならない）の境界だけテストにした。0ミリ秒は書いていない。

### 推測した点（第3版）

1. **過去の日時のとき「保存もしない」**：SPEC-020 の「エラーにする」を、「リクエストを受け付けず、何も変えない」と読んだ（エラーを返しながら URL だけ保存される状態を、仕様が望むとは読めない）。今の `updateMeetingUrl` は「保存してから、保存後の値で通知を選ぶ」順なので、実装は「保存の前に、`findOneOrFail` で取った確定面接日時を見る」順に直す必要がある。**マネージャーが仕様の意図と違うと判断したら、「面接URLを保存しない」3件（手入力1・発行2）を外してほしい**。
2. **Google Meet で発行するとき、過去なら Google の予定も作らない**：外の予定を作ってから 400 を返す状態（予定だけが残る）は、「エラーにする」に合わないと読んだ。これも仕様に明記はない。
3. 確定面接日時を管理画面で過去の日時に**保存する**こと（API #8 の `update`）は、SPEC-020 の対象外と読んだ（案内を送る2経路だけ）。テストは書いていない。
4. 「通知を1つも送らない」の通知は、このサービスが呼ぶ4つ（応募者LINE・運営グループLINE・日時つきメール・URLだけのメール）。ほかの通知を足したら、このテストの一覧（`notificationMocks`）にも足す必要がある。
5. SPEC-021 の「エラーログが残る」は、`Logger.prototype.error` が1回以上呼ばれることで確かめた（呼ばれ方・文言は見ない）。「送り先0人でも `sendMail` を呼ぶかどうか」は確かめていない（05 に決めがなく、内部の手順のため）。
6. 層の分け方は第1・2版と同じ（サービスのテスト＝オーケストレーション）。

### 実装前の状態の確認（第3版）

- 実行：`cd /home/user/nests-webapp-001 && npx jest`（HEAD 64db98b に、第3版のテストだけを足した状態）
- 結果：232件中、**16件が失敗**（teachers 12、jobs 4）、216件が成功（既存 211 + 新しい5件）。失敗は、上の表で「失敗」と書いた件だけ。ほかのテストの失敗はない
- 実装があるときの確かめ：一時的に、SPEC-020（保存の前に過去を見て 400）・SPEC-021（送り先0人ならメールを失敗として扱う）を満たす最小の実装を入れて `npx jest` を実行。新しいテスト21件はすべて通り、既存の失敗は上の19件だけ（上の「既存のテストへの影響」）。確かめたあと `git checkout` で実装を元に戻した（`git status` に実装の変更なし）
- 型：`npx tsc --noEmit -p tsconfig.json`（`src/`・`test/` の行）は、`auth.service.spec.ts(142)`・`dev-seed.service.spec.ts`（47、61、71、81、91）の既存分だけ。新しい誤りなし
- リント・整形：変更した2ファイルは `npx eslint`（`--fix` なし）・`npx prettier --check` とも指摘なし
- 既存のテストを変えていないことの確認：`python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 46e0e61` と `… fb7cff6`（`/home/user/agents-dev-team` で実行）：どちらも「既存のテストの変更はありません」。`git diff HEAD~1 HEAD` の消えた行（`^-`）は 0 行。Python で追記したため hook は見ていない

### 使ってみて分かったこと

- 時計を固定するときは、`jest.useFakeTimers({ now, doNotFake: [Date 以外の全部] })` にすると `Date` だけが偽になり、`await`・`setTimeout`・NestJS の `Test.createTestingModule` に影響しない（jest 30、この版で確かめた）。外側の `beforeEach`（モジュールの作成）が先に走るので、内側の `beforeEach` で偽にすれば、モジュールの作成は本物の時計で行われる。`afterEach` で `jest.useRealTimers()` を忘れると、後ろのテストが影響を受ける。
- 固定の日付を使うテストは、実装が「今」を見るようになった瞬間に古くなる。今の時刻を見る仕様（SPEC-020 のような）を足すときは、同じファイルの既存のテストの日付を先に確かめる。

### 追記（Q-019・Q-020 の回答）

テストのコミット：`a392f52`（`src/teachers/teachers.service.spec.ts` に6件を追記。既存の行は変えていない）。層：オーケストレーションのテスト（サービス、モックあり）。時計の固定は第3版の SPEC-020 の describe の準備（`now` = 2026-12-09T03:00:00Z）をそのまま使う。

| 仕様ID | テスト | 期待値の根拠 | 今の実装での結果 |
| --- | --- | --- | --- |
| SPEC-020（ちょうど今） | `updateMeetingUrl`：確定面接日時が今と同じ（差0ミリ秒）のとき、エラーにならず日時＋URLのメールを送る | 「今より過去」→ 0ミリ秒は過去でない | 通る（今は過去を見ないため）。実装後も通る必要がある |
| SPEC-020（ちょうど今） | `issueMeeting`：同上 | 同上 | 同上 |
| SPEC-020・Q-019（1）：手入力 | `issueMeeting` に `{ meetingUrl, notify: false }`、確定面接日時が1日前のとき、エラーにならず面接URLを保存する | Q-019：通知しない登録はエラーにしない | 通る（今の notify=false の動き） |
| 同：Google Meet | `issueMeeting` に `{ notify: false }`、1日前のとき、エラーにならず発行したURLを保存する | 同上 | 通る |
| 同：手入力・通知 | 通知を1つも送らない（4つの通知のモックとも） | 「通知しない」 | 通る |
| 同：Google Meet・通知 | 通知を1つも送らない | 同上 | 通る |

- **Q-020（エラーのときは何も変えない）**：第3版の「面接URLを保存しない」3件・「Google の予定を作らない」1件で確かめ済み。足していない。
- **期待値を決められなかったケース**：なし（第3版の「期待値を決められなかったケース」1・2 は、Q-019・SPEC-020 の更新で決まった。1 は上の notify=false の4件、2 は上の0ミリ秒の2件）。
- **推測した点**：Google Meet で `notify: false` かつ過去の場合も、Q-019 の「通知しない登録はエラーにしない」に含めた（Google の予定は作る＝今の動き。予定を作るかどうかは確かめていない）。
- **実行**：`npx jest` 238件中 226件成功・12件失敗。失敗は第3版の SPEC-020 の12件（実装待ち、想定どおり）で、新しい6件はすべて成功。型（`teachers.service.spec.ts` の誤り 0件）、eslint、prettier 指摘なし。
- **実装後の注意**：実装が `notify === false` のときも過去を見て 400 にすると、上の4件が失敗する（Q-019 に反する）。過去の確認は「通知する（`notify ?? true`）ときだけ」。ただし `updateMeetingUrl`（PATCH）は常に通知するので、過去の確認は常にある。
- **既存のテストの変更の確認**：`python3 scripts/check-tests-unchanged.py /home/user/nests-webapp-001 bacfcd0`（`/home/user/agents-dev-team` で実行）：既存のテストの変更なし。
