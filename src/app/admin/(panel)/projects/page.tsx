import { asc, desc } from "drizzle-orm";
import ActionForm from "@/components/admin/ActionForm";
import { getDb } from "@/db";
import { projects as projectsTable } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { deleteProjectAction, saveProjectAction } from "../../_actions/projects";

export const metadata = { title: "Projects" };

type ProjectRow = typeof projectsTable.$inferSelect;

function ProjectFields({ project }: { project?: ProjectRow }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="admin-field sm:col-span-2">
        <span>Title</span>
        <input name="title" required maxLength={100} defaultValue={project?.title} />
      </label>
      <label className="admin-field sm:col-span-2">
        <span>What it is</span>
        <textarea name="description" required rows={3} maxLength={500} defaultValue={project?.description} />
      </label>
      <label className="admin-field">
        <span>Link (optional)</span>
        <input name="url" type="url" placeholder="https://" defaultValue={project?.url ?? ""} />
      </label>
      <label className="admin-field">
        <span>Code link (optional)</span>
        <input name="repoUrl" type="url" placeholder="https://github.com/…" defaultValue={project?.repoUrl ?? ""} />
      </label>
      <label className="admin-field">
        <span>{project?.imageUrl ? "Replace picture" : "Picture (optional)"}</span>
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" />
      </label>
      <label className="admin-field">
        <span>Order (lower comes first)</span>
        <input name="position" type="number" step={1} defaultValue={project?.position ?? 0} />
      </label>
      {project?.imageUrl && (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="removeImage" /> Remove the current picture
        </label>
      )}
    </div>
  );
}

export default async function ProjectsAdminPage() {
  await requireAdmin();
  const projects = await getDb()
    .select()
    .from(projectsTable)
    .orderBy(asc(projectsTable.position), desc(projectsTable.createdAt));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
        <p className="mt-1 text-muted">Shown at /projects.</p>
      </div>

      {projects.map((project) => (
        <section key={project.id} className="admin-panel" aria-labelledby={`project-${project.id}`}>
          <h2 id={`project-${project.id}`} className="admin-panel-title">
            {project.title}
          </h2>
          <ActionForm action={saveProjectAction} submitLabel="Save" className="flex flex-col gap-4">
            <input type="hidden" name="id" value={project.id} />
            <ProjectFields project={project} />
          </ActionForm>
          <ActionForm
            action={deleteProjectAction}
            submitLabel="Delete project"
            tone="danger"
            confirm={`Delete "${project.title}"?`}
            className="mt-3"
          >
            <input type="hidden" name="id" value={project.id} />
          </ActionForm>
        </section>
      ))}

      <section className="admin-panel" aria-labelledby="new-project">
        <h2 id="new-project" className="admin-panel-title">
          New project
        </h2>
        <ActionForm action={saveProjectAction} submitLabel="Add project" className="flex flex-col gap-4">
          <ProjectFields />
        </ActionForm>
      </section>
    </div>
  );
}
