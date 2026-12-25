import Image from "next/image";
import { Crown, ShieldCheck, Sparkle, Strategy } from "@phosphor-icons/react/dist/ssr";
import { MotionSection } from "@/components/MotionSection";
import { PageHeading } from "@/components/ui/PageHeading";
import { teamIntro, teamMembers } from "@/lib/data/team";

const icons = [Strategy, ShieldCheck, Sparkle, Crown];

export const metadata = {
  title: "团队介绍"
};

export default function TeamPage() {
  return (
    <main className="px-4 pb-24 pt-32">
      <section className="mx-auto max-w-7xl">
        <PageHeading label="TEAM" title="琢光绮梦团队" icon="flag" />
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-12">
          <div className="relative aspect-video overflow-hidden rounded-card shadow-lift">
            <Image
              src="/images/server/group-main-gate.jpg"
              alt="琢光绮梦团队合影"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 760px"
              className="object-cover"
            />
          </div>
          <p className="text-lg leading-9 text-ink-soft">{teamIntro}</p>
        </div>
      </section>

      <MotionSection className="mx-auto mt-20 grid max-w-7xl gap-4 md:grid-cols-2">
        {teamMembers.map((member, index) => {
          const Icon = icons[index % icons.length];
          return (
            <article key={member.id} className="panel panel-hover flex items-start gap-5 p-7">
              {member.avatarUrl ? (
                <Image src={member.avatarUrl} alt={`${member.displayName}头像`} width={72} height={72} className="size-[72px] shrink-0 rounded-box object-cover" />
              ) : (
                <div className="grid size-[72px] shrink-0 place-items-center rounded-box text-[#0d1a42]" style={{ background: member.accent }}>
                  <Icon size={30} weight="fill" />
                </div>
              )}
              <div>
                <h2 className="text-2xl font-bold">{member.formalName}</h2>
                <p className="mt-1 font-medium text-primary">{member.role}</p>
                <p className="mt-3 text-sm leading-7 text-ink-soft">{member.description}</p>
              </div>
            </article>
          );
        })}
      </MotionSection>
    </main>
  );
}
