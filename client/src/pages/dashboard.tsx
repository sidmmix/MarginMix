import { Link } from "wouter";
import { ArrowUpRight, Calculator, ClipboardList, Gauge } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { BrandName } from "@/components/brand-name";
import { engagementJourneyCopy } from "@shared/public-page-copy";

const workspaceActions = [
  {
    href: "/free-tier/input",
    title: "Engagement leak calculator",
    detail: "Estimate delivery and scope exposure from the assumptions you enter.",
    icon: Calculator,
  },
  {
    href: "/quick-profiler",
    title: "Quick margin risk check",
    detail: "Get an initial view of engagement risk in a short set of questions.",
    icon: Gauge,
  },
  {
    href: "/assessment",
    title: "Margin risk assessment",
    detail: "Review the conditions that may affect the economics of a specific engagement.",
    icon: ClipboardList,
  },
] as const;

export default function Dashboard() {
  const { user } = useAuth();
  const firstName = user?.firstName?.trim();

  return (
    <div className="mm-page mm-dashboard min-h-screen">
      <Header />
      <div className="h-16" aria-hidden="true" />

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="mm-eyebrow mb-3">Workspace</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#183b37] sm:text-4xl">
          {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[#60776f]">
          <BrandName className="mm-brand-pad" /> helps you see margin pressure before delivery begins.
          Start with a current tool below.
        </p>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#60776f]">
          {engagementJourneyCopy.summary}
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {workspaceActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="rounded-[1.4rem] border border-[#d7e4d9] bg-[#fffefa] p-5 shadow-[0_8px_28px_rgba(24,59,55,0.06)] transition-transform hover:-translate-y-0.5"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#e7f0e8] text-[#146d58]">
                  <Icon size={18} />
                </span>
                <h2 className="mt-4 text-lg font-bold text-[#183b37]">{action.title}</h2>
                <p className="mt-2 text-sm leading-6 text-[#60776f]">{action.detail}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#146d58]">
                  Open <ArrowUpRight size={15} />
                </span>
              </Link>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
