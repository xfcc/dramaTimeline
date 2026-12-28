import type { Drama, Dynasty } from "@/types";

export type Person = {
  key: string;
  zh: string;
  aliases: string[];
  courtesyZh: string;
  descZh: string;
  dynasty_id: string;
  eraRegimes?: string[];
  span: [number, number];
  spanUnknown?: "birth" | "death" | "both";
  profileFile: "core" | "detail";
  profileLine: number;
  detailLine: number;
};

export const roles = ["核心人物", "重要人物", "出场人物"] as const;
type Link = {
  drama_id: string;
  person_id: string;
  character: string;
  role: (typeof roles)[number];
  description: string;
  sources: string[];
};
type Catalog = {
  people: Person[];
  links: Link[];
  origin: {
    name: string;
    copyright: string;
    license: string;
    changes: string;
    core: { url: string };
    detail: { url: string };
  };
  license: string;
};

export function lifeSpan(p: Person) {
  const year = (n: number) => (n < 0 ? "前" + -n : n) + "年";
  if (p.spanUnknown === "both") return "生卒年不详";
  if (p.spanUnknown === "birth") return "生年不详 · 卒于" + year(p.span[1]);
  if (p.spanUnknown === "death") return "生于" + year(p.span[0]) + " · 卒年不详";
  return year(p.span[0]) + " — " + year(p.span[1]);
}

// The first alias can itself be another title. Take the name from the atlas heading.
export function displayName(p: Person) {
  if (!/(帝|宗|皇|汗|秦孝公|秦昭襄王|武则天|光绪)$/.test(p.zh)) return p.zh;
  const name = p.courtesyZh
    .split(" · ")[0]
    .replace(/^爱新觉罗·/, "")
    .split("（")[0];
  return p.aliases.includes(name) ? p.zh + " · " + name : p.zh;
}

export function indexPeople(data: Catalog, dramas: Drama[], periods: Dynasty[]) {
  const people = [...data.people].sort((a, b) => a.span[0] - b.span[0]);
  const eras = new Map(periods.map((d) => [d.id, d]));
  const byId = new Map(people.map((p) => [p.key, p]));
  const dramaById = new Map(dramas.map((d) => [d.id, d]));
  const byDrama = new Map<string, { person: Person; link: Link }[]>();
  const byPerson = new Map<string, { drama: Drama; link: Link }[]>();
  for (const link of data.links) {
    const drama = dramaById.get(link.drama_id);
    const person = byId.get(link.person_id);
    if (!person || !drama) continue;
    if (!byDrama.has(drama.id)) byDrama.set(drama.id, []);
    if (!byPerson.has(person.key)) byPerson.set(person.key, []);
    byDrama.get(drama.id)!.push({ person, link });
    byPerson.get(person.key)!.push({ drama, link });
  }
  const compare = (a: { link: Link }, b: { link: Link }) =>
    roles.indexOf(a.link.role) - roles.indexOf(b.link.role);
  for (const list of byDrama.values()) list.sort(compare);
  for (const list of byPerson.values())
    list.sort((a, b) => compare(a, b) || a.drama.release_year - b.drama.release_year);

  const names = new Map(
    people.map((p) => [
      p.key,
      [
        p.zh,
        ...p.aliases,
        ...p.courtesyZh.split(" · ").filter((s) => /字|^号|[帝宗公侯王]$/.test(s)),
        ...(byPerson.get(p.key) ?? []).map((row) => row.link.character),
      ],
    ]),
  );
  return { people, eras, names, byId, byPerson, byDrama, origin: data.origin, license: data.license };
}
export type PeopleIndex = ReturnType<typeof indexPeople>;
