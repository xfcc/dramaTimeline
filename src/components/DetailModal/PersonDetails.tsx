import { EntryLink } from "../EntryLink";
import { publicPath } from "../../../shared/urls.mjs";
import { useReveal } from "../useReveal";
import { useState } from "react";
import { useStaticReading } from "./useStaticReading";
import { displayName, lifeSpan, roles, type PeopleIndex, type Person } from "@/lib/people";
import { RelatedDrama } from "./RelatedDrama";

export function DramaPeople({
  index,
  id,
  initial,
  open,
}: {
  index: PeopleIndex;
  id: string;
  initial: boolean;
  open: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(initial);
  const staticReading = useStaticReading();
  const section = useReveal<HTMLDivElement>("section", expanded);
  const entries = index.byDrama.get(id);
  if (!entries) return null;

  function chips(rows: NonNullable<typeof entries>) {
    const compact =
      rows.length >= 5 &&
      rows.every(({ person, link }) => person.zh === link.character && person.zh.length <= 4);
    return (
      <div className={compact ? "grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-2" : "flex flex-wrap gap-2"}>
        {rows.map(({ person, link }) => (
          <EntryLink kind="person" entryId={person.key}
            key={person.key}
            onClick={() => open(person.key)}
            className={`inline-block text-center min-h-10 cursor-pointer rounded-md border px-3 py-2 entry-name max-[360px]:px-2 hover:bg-white/10 ${
              link.role === "核心人物"
                ? "border-[#c9a96e]/50 bg-[#c9a96e]/5 text-[var(--timeline-gold)]"
                : "border-white/15"
            }`}
          >
            {person.zh}
            {link.character !== person.zh && "（" + link.character + "）"}
          </EntryLink>
        ))}
      </div>
    );
  }

  return (
    <section className="border-t border-white/10 pt-4">
      <h3 className="mb-3 font-medium text-lg">
        历史人物 <small className="text-[var(--timeline-gold)]">{entries.length}</small>
      </h3>
      <div ref={section} id="drama-people" className="space-y-4">
        {expanded || (staticReading && entries.length > 6)
          ? roles.map((role) => {
              const rows = entries.filter((row) => row.link.role === role);
              return rows.length ? (
                <div key={role}>
                  <h4 className="mb-2 text-xs text-[var(--fg-muted)]">{role}</h4>
                  {chips(rows)}
                </div>
              ) : null;
            })
          : chips(entries.slice(0, 6))}
      </div>
      {!staticReading && entries.length > 6 && (
        <button
          className="event-action mt-2 w-full"
          aria-expanded={expanded}
          aria-controls="drama-people"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "收起历史人物 ↑" : "展开全部 " + entries.length + " 位历史人物 ↓"}
        </button>
      )}
    </section>
  );
}

export function PersonDetails({
  index,
  person,
  initial,
  open,
}: {
  index: PeopleIndex;
  person: Person;
  initial: boolean;
  open: (id: string) => void;
}) {
  const { origin } = index;
  const entries = index.byPerson.get(person.key) ?? [];
  const name = displayName(person);
  const heading = person.courtesyZh
    .split(" · ")
    .filter((s) => !name.includes(s.replace(/^爱新觉罗·/, "")))
    .join(" · ");
  return (
    <>
      <div>
        <h1 className="entry-title">{name}</h1>
        <p className="mt-2 text-sm text-[var(--timeline-gold)]">
          <a href={publicPath("dynasty", person.dynasty_id)}>{index.eras.get(person.dynasty_id)?.name}</a>
          {" · "}{[...(person.eraRegimes ?? []), lifeSpan(person)].join(" · ")}
        </p>
        {heading && <p className="mt-2 history-note">{heading}</p>}
      </div>
      <section className="related-list">
        <h3 className="mb-2 font-medium text-lg">相关剧集 · {entries.length}</h3>
        {entries.map(({ drama, link }) => (
          <RelatedDrama
            key={drama.id}
            drama={drama}
            role={link.role}
            extra={link.character !== person.zh ? "剧中称为「" + link.character + "」" : undefined}
            description={link.description}
            sources={link.sources}
            sourceLabel="出场依据"
            open={open}
          />
        ))}
      </section>
      <div className="space-y-3 text-sm leading-6 text-[var(--fg-muted)]">
        <details open={initial}>
          <summary>人物生平 · 江山时序</summary>
          <p className="my-2 history-text biography">{person.descZh}</p>
          <a
            className="mr-4 underline"
            href={origin[person.profileFile].url + "#L" + person.profileLine}
            target="_blank"
            rel="noreferrer"
          >
            人物原录 ↗
          </a>
          <a
            className="underline"
            href={origin.detail.url + "#L" + person.detailLine}
            target="_blank"
            rel="noreferrer"
          >
            生平出处 ↗
          </a>
        </details>
        <a
          className="block text-[var(--timeline-gold)]"
          target="_blank"
          rel="noreferrer"
          href={"https://deanchen.me/jiangshan-map/?person=" + encodeURIComponent(person.key)}
        >
          在江山时序中查看{person.zh} ↗
        </a>
        <p className="text-xs">
          {origin.copyright} · {origin.license}
        </p>
      </div>
    </>
  );
}
