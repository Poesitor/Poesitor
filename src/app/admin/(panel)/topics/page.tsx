import ActionForm from "@/components/admin/ActionForm";
import { getDb } from "@/db";
import { listTopicsWithCounts, type TopicRow } from "@/lib/admin/topics";
import { requireAdmin } from "@/lib/auth";
import { createTopicAction, deleteTopicAction, updateTopicAction } from "../../_actions/topics";

export const metadata = { title: "Topics" };

function TopicFields({ topic }: { topic?: TopicRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="admin-field">
        <span>Name</span>
        <input name="name" required maxLength={60} defaultValue={topic?.name} />
      </label>
      <label className="admin-field">
        <span>Order (lower comes first)</span>
        <input name="position" type="number" step={1} defaultValue={topic?.position ?? 0} />
      </label>
      <label className="admin-field sm:col-span-2">
        <span>Description</span>
        <textarea name="description" rows={2} maxLength={300} defaultValue={topic?.description} />
      </label>
      <label className="admin-field">
        <span>Colour on light backgrounds</span>
        <input name="accentLight" type="color" defaultValue={topic?.accentLight ?? "#1d4ed8"} />
      </label>
      <label className="admin-field">
        <span>Colour on dark backgrounds</span>
        <input name="accentDark" type="color" defaultValue={topic?.accentDark ?? "#60a5fa"} />
      </label>
    </div>
  );
}

export default async function TopicsPage() {
  await requireAdmin();
  const topics = await listTopicsWithCounts(getDb());

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Topics</h1>
        <p className="mt-1 text-muted">A topic&apos;s slug is the first part of its post URLs, so it can&apos;t change once the topic exists.</p>
      </div>

      {topics.map((topic) => (
        <section key={topic.id} className="admin-panel" aria-labelledby={`topic-${topic.id}`}>
          <h2 id={`topic-${topic.id}`} className="admin-panel-title">
            <span className="inline-block size-3 rounded-full" style={{ background: topic.accentLight }} aria-hidden /> {topic.name}{" "}
            <span className="font-normal text-muted">
              /{topic.slug} · {topic.postCount} post{topic.postCount === 1 ? "" : "s"}
            </span>
          </h2>
          <ActionForm action={updateTopicAction} submitLabel="Save" className="flex flex-col gap-4">
            <input type="hidden" name="id" value={topic.id} />
            <TopicFields topic={topic} />
          </ActionForm>
          {topic.postCount === 0 && (
            <ActionForm
              action={deleteTopicAction}
              submitLabel="Delete topic"
              tone="danger"
              confirm={`Delete the topic "${topic.name}"?`}
              className="mt-3"
            >
              <input type="hidden" name="id" value={topic.id} />
            </ActionForm>
          )}
        </section>
      ))}

      <section className="admin-panel" aria-labelledby="new-topic">
        <h2 id="new-topic" className="admin-panel-title">
          New topic
        </h2>
        <ActionForm action={createTopicAction} submitLabel="Add topic" className="flex flex-col gap-4">
          <label className="admin-field">
            <span>Slug (fixed once created)</span>
            <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="home-studio" />
          </label>
          <TopicFields />
        </ActionForm>
      </section>
    </div>
  );
}
