import type { Metadata } from "next";
import Picture from "@/components/content/Picture";
import { getProjects } from "@/lib/content";
import { pageMetadata, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/projects",
  title: "Projects",
  description: `Things ${site.author} has built.`,
});

export default async function ProjectsPage() {
  const projects = await getProjects();

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
      {projects.length === 0 ? (
        <p className="text-muted">Projects are on their way.</p>
      ) : (
        <ul className="flex flex-col gap-10">
          {projects.map((project) => (
            <li key={project.id} className="flex flex-col gap-3">
              {project.image && (
                <Picture
                  image={{ ...project.image, alt: "", blurDataUrl: null }}
                  className="w-full rounded-lg border border-border"
                />
              )}
              <h2 className="text-xl font-semibold">{project.title}</h2>
              <p className="whitespace-pre-line text-muted">{project.description}</p>
              {(project.url || project.repoUrl) && (
                <p className="flex flex-wrap gap-4 text-sm font-medium">
                  {project.url && (
                    <a href={project.url} className="underline underline-offset-4 hover:text-muted">
                      Visit {project.title}
                    </a>
                  )}
                  {project.repoUrl && (
                    <a href={project.repoUrl} className="underline underline-offset-4 hover:text-muted">
                      Source code
                    </a>
                  )}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
