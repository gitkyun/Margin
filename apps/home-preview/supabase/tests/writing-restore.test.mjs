import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const [
  owner,
  outsider,
  professor,
  collaborator,
  researchId,
  documentId,
  versionId,
] = Array.from({ length: 7 }, () => randomUUID());
const content = (text) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

async function as(user, role = "authenticated") {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [
    user ?? "",
  ]);
  await db.exec(role === "anon" ? "set role anon" : "set role authenticated");
}

async function call(name, ...args) {
  const params = args.map((_, index) => `$${index + 1}`).join(", ");
  return (await db.query(`select public.${name}(${params}) as value`, args))
    .rows[0].value;
}

const save = (kind, record) =>
  call("rms_save_record", kind, JSON.stringify(record));
const restore = (request) =>
  call("rms_restore_document_version", JSON.stringify(request));
const snapshot = async () => {
  const { documents, documentVersions } = await call("rms_bootstrap");
  return {
    document: documents.find((doc) => doc.id === documentId),
    versions: documentVersions
      .filter((version) => version.documentId === documentId)
      .sort((a, b) => a.number - b.number),
  };
};

let original;
let current;
const request = (base = current) => ({
  requestKey: randomUUID(),
  documentId,
  versionId,
  baseUpdatedAt: base.updatedAt,
});

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users(
      id uuid primary key, email text, email_confirmed_at timestamptz,
      raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table storage.buckets(
      id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects(
      id uuid primary key default gen_random_uuid(), bucket_id text, name text,
      metadata jsonb, unique(bucket_id, name));
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    grant select, insert, update, delete on storage.objects to authenticated;
    grant all on storage.objects to service_role;
  `);
  const migrations = new URL("../migrations/", import.meta.url);
  for (const file of (await readdir(migrations))
    .filter((path) => path.endsWith(".sql"))
    .sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));

  for (const [user, name] of [
    [owner, "owner"],
    [outsider, "outsider"],
    [professor, "professor"],
    [collaborator, "editor"],
  ]) {
    await db.query(
      "insert into auth.users(id, email, email_confirmed_at) values ($1, $2, now())",
      [user, `${name}@example.test`],
    );
    await db.query(
      "insert into public.rms_demo_accounts(user_id) values ($1)",
      [user],
    );
  }
  await as(owner);
  await call(
    "rms_save_research",
    JSON.stringify({ id: researchId, ownerId: owner, name: "가상 연구" }),
  );
  original = await save("documents", {
    id: documentId,
    researchId,
    title: "이전 원고",
    type: "manuscript",
    content: content("이전 내용"),
    text: "이전 내용",
    visibility: "private",
  });
  await save("documentVersions", {
    id: versionId,
    researchId,
    documentId,
    title: original.title,
    content: original.content,
    text: original.text,
  });
  current = await save("documents", {
    ...original,
    title: "현재 원고",
    content: content("현재 내용"),
    text: "현재 내용",
  });
  await db.exec("reset role");
  await db.query(
    "insert into public.rms_members(research_id, user_id, role, status) values ($1, $2, 'editor', 'active')",
    [researchId, collaborator],
  );
});

after(() => db.close());

test("마지막 버전 저장 실패 시 본문·직전 버전·요청 기록을 함께 취소한다", async () => {
  const input = {
    ...request(),
    draft: {
      title: "작성 중인 제목",
      content: content("작성 중인 내용"),
      text: "작성 중인 내용",
      visibility: "private",
    },
  };
  await db.exec(`
    create function public.fail_final_version() returns trigger language plpgsql as $$
    begin
      if new.kind = 'documentVersions' and new.data->>'number' = '3' then
        raise exception 'final version write failed';
      end if;
      return new;
    end $$;
    create trigger fail_final_version before insert on public.rms_records
    for each row execute function public.fail_final_version();
  `);
  try {
    await as(owner);
    await assert.rejects(restore(input), /final version write failed/);
    const unchanged = await snapshot();
    assert.deepEqual(unchanged.document, current);
    assert.deepEqual(
      unchanged.versions.map((version) => version.number),
      [1],
    );
  } finally {
    await db.exec(
      "reset role; drop trigger fail_final_version on public.rms_records",
    );
  }

  await as(owner);
  const saved = await restore(input);
  assert.equal(saved.title, original.title);
  assert.equal(saved.visibility, "private");
  let state = await snapshot();
  assert.deepEqual(
    state.versions.map((version) => [
      version.number,
      version.title,
      version.snapshotVisibility,
    ]),
    [
      [1, "이전 원고", undefined],
      [2, "작성 중인 제목", "private"],
      [3, "이전 원고", "private"],
    ],
  );
  assert.deepEqual(state.versions[1].content, input.draft.content);

  // A replay after another edit acknowledges the first restore without overwriting newer work.
  const newer = await save("documents", { ...saved, title: "복원 뒤 편집" });
  assert.deepEqual(await restore(input), newer);
  await assert.rejects(restore({ ...input, baseUpdatedAt: newer.updatedAt }), {
    code: "22023",
  });
  state = await snapshot();
  assert.equal(state.versions.length, 3);
  assert.deepEqual(state.document, newer);
});

test("익명·다른 연구자·교수·공동연구자는 비공개 문서를 복원할 수 없다", async () => {
  for (const user of [null, outsider, professor, collaborator]) {
    await as(user, user === null ? "anon" : "authenticated");
    await assert.rejects(restore(request()), { code: "42501" });
  }
});

test("오래된 본문과 비공개 초안의 공유 문서 복원을 거절한다", async () => {
  await as(owner);
  const before = await snapshot();
  await assert.rejects(restore(request()), { code: "PT409" });
  const shared = await save("documents", {
    ...before.document,
    visibility: "shared",
  });
  const draft = {
    title: "내 초안",
    content: content("개인 글"),
    text: "개인 글",
    visibility: "private",
  };
  await assert.rejects(restore({ ...request(shared), draft }), {
    code: "PT409",
  });
  assert.deepEqual(await snapshot(), {
    document: shared,
    versions: before.versions,
  });

  await as(collaborator);
  const saved = await restore(request(shared));
  assert.equal(saved.visibility, "shared");
  assert.deepEqual(
    (await snapshot()).versions.slice(-2).map((v) => v.snapshotVisibility),
    ["shared", "shared"],
  );
});

test("본문이 같아도 공개 범위만 바뀌면 직전 상태를 보존한다", async () => {
  await as(owner);
  const { document, versions } = await snapshot();
  const privateDoc = await save("documents", {
    ...document,
    visibility: "private",
  });
  const restored = await restore(request(privateDoc));
  const afterRestore = await snapshot();
  assert.equal(restored.visibility, "private");
  assert.equal(afterRestore.versions.length, versions.length + 2);
  assert.deepEqual(
    afterRestore.versions.slice(-2).map((item) => item.snapshotVisibility),
    ["private", "private"],
  );
});
