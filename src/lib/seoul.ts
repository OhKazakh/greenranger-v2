import type { I18nString, Location, MaterialType } from "@/types";

// Drop-off points in Seoul, from district datasets on Korea's Public Data Portal
// (data.go.kr), downloaded 16 December 2026. public/data/seoul-points.json keeps the
// address and coordinates of every row that had valid ones; the number in each id
// is the dataset it came from: https://www.data.go.kr/data/<number>/fileData.do
//
// Clothing collection boxes (no usage restrictions):
//   15127100 Songpa-gu     file of 2026-09-18
//   15137988 Gangdong-gu   file of 2026-07-27
//   15126958 Seongdong-gu  file of 2026-07-24
//   15068021 Dongjak-gu    file of 2026-01-08
//   15127131 Gangnam-gu    file of 2024-03-11
//   15127304 Jungnang-gu   file of 2024-03-19
//   15127036 Seongbuk-gu   file of 2024-03-07
//   15105196 Yangcheon-gu  file of 2026-09-04
//   15106473 Yeongdeungpo-gu file of 2026-09-18
// Battery and fluorescent lamp boxes:
//   15038000 Jungnang-gu   file of 2026-01-31 (KOGL type 1: attribution required)
//   15038083 Seongbuk-gu   file of 2019-08-23 (no usage restrictions; old)
//
// These publish addresses only; the coordinates were looked up with the Kakao Local API
// (address search) on 19 December 2026:
//   Clothing boxes:  15104622 Jongno-gu (file of 2026-09-15), 15068871 Guro-gu (2025-06-01)
//   Battery and lamp boxes: 15038384 Dongjak-gu (2026-01-13), 15038093 Yeongdeungpo-gu
//   (2025-06-30), 15038206 Songpa-gu (2026-09-07), 15133679 Jongno-gu (2025-11-25)
// Kakao's terms forbid storing API results, so check them before this file goes public.
//
// Not included: Seocho (KOGL type 4 forbids changes) and the districts without a file.

type Kind = "clothes" | "batteries";
type District = "songpa" | "gangdong" | "seongdong" | "dongjak" | "gangnam" | "jungnang" | "seongbuk" | "yangcheon" | "yeongdeungpo" | "jongno" | "guro";
export type SeoulRow = [id: string, kind: Kind, district: District, address: string, lat: number, lng: number];

const DISTRICTS: Record<District, I18nString> = {
  songpa: { en: "Songpa-gu", ko: "송파구", ru: "Сонпхагу", kk: "Сонпхагу" },
  gangdong: { en: "Gangdong-gu", ko: "강동구", ru: "Кандонгу", kk: "Кандонгу" },
  seongdong: { en: "Seongdong-gu", ko: "성동구", ru: "Сондонгу", kk: "Сондонгу" },
  dongjak: { en: "Dongjak-gu", ko: "동작구", ru: "Тонджакку", kk: "Тонджакку" },
  gangnam: { en: "Gangnam-gu", ko: "강남구", ru: "Каннамгу", kk: "Каннамгу" },
  jungnang: { en: "Jungnang-gu", ko: "중랑구", ru: "Чуннангу", kk: "Чуннангу" },
  seongbuk: { en: "Seongbuk-gu", ko: "성북구", ru: "Сонбукку", kk: "Сонбукку" },
  yangcheon: { en: "Yangcheon-gu", ko: "양천구", ru: "Янчхонгу", kk: "Янчхонгу" },
  yeongdeungpo: { en: "Yeongdeungpo-gu", ko: "영등포구", ru: "Ёндынпхогу", kk: "Ёндынпхогу" },
  jongno: { en: "Jongno-gu", ko: "종로구", ru: "Чонногу", kk: "Чонногу" },
  guro: { en: "Guro-gu", ko: "구로구", ru: "Курогу", kk: "Курогу" },
};

const KINDS: Record<Kind, { materials: MaterialType[]; name: I18nString; description: I18nString }> = {
  clothes: {
    materials: ["clothes"],
    name: { en: "Clothing box", ko: "의류수거함", ru: "Бокс для одежды", kk: "Киім жәшігі" },
    description: {
      en: "Street collection box for clean, dry clothes and shoes. Location from district open data; not checked in person.",
      ko: "깨끗하고 마른 의류와 신발을 넣는 수거함입니다. 자치구 공공데이터 기준 위치이며 현장 확인은 하지 않았습니다.",
      ru: "Уличный бокс для чистой сухой одежды и обуви. Адрес из открытых данных района, на месте не проверялся.",
      kk: "Таза, құрғақ киім мен аяқ киімге арналған жәшік. Мекенжайы ауданның ашық деректерінен алынған, орнында тексерілмеген.",
    },
  },
  batteries: {
    materials: ["batteries"],
    name: { en: "Battery and lamp box", ko: "폐건전지·폐형광등 수거함", ru: "Бокс для батареек и ламп", kk: "Батарея мен шам жәшігі" },
    description: {
      en: "Collection box for used batteries and fluorescent lamps. Location from district open data; not checked in person.",
      ko: "폐건전지와 폐형광등 수거함입니다. 자치구 공공데이터 기준 위치이며 현장 확인은 하지 않았습니다.",
      ru: "Бокс для использованных батареек и люминесцентных ламп. Адрес из открытых данных района, на месте не проверялся.",
      kk: "Қолданылған батареялар мен люминесцентті шамдарға арналған жәшік. Мекенжайы ауданның ашық деректерінен алынған, орнында тексерілмеген.",
    },
  },
};

const SLUG_PREFIX = "seoul-";
export const isSeoulSlug = (slug: string) => slug.startsWith(SLUG_PREFIX);

export function toSeoulLocation([id, kind, district, address, lat, lng]: SeoulRow): Location {
  const { materials, name, description } = KINDS[kind];
  const d = DISTRICTS[district];
  return {
    id: SLUG_PREFIX + id,
    slug: SLUG_PREFIX + id,
    category: "kiosk",
    name: {
      en: `${name.en}, ${d.en}`,
      ko: `${d.ko} ${name.ko}`,
      ru: `${name.ru}, ${d.ru}`,
      kk: `${name.kk}, ${d.kk}`,
    },
    description,
    // Korean addresses are what signs and map apps use, so they are not translated.
    address: { en: address, ko: address, ru: address, kk: address },
    position: { lat, lng },
    materials,
    schedule: null,
    phone: null,
    website: null,
    photos: [],
    verified: false,
    createdAt: "2026-12-16",
  };
}

let loading: Promise<Location[]> | null = null;

export function getSeoulPoints(): Promise<Location[]> {
  loading ??= fetch("/data/seoul-points.json")
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<SeoulRow[]>;
    })
    .then((rows) => rows.map(toSeoulLocation))
    .catch((err) => {
      loading = null;
      throw err;
    });
  return loading;
}
