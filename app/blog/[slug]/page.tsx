/* Blog post page — design guide §7, in order:
   Nav (layout) -> Hero Fan on the post tint -> title block (display-lg,
   italic hook, meta chips) -> Affiliate Disclosure Box (always, before any
   product) -> intro -> product blocks (numbered, direct tagged Amazon
   links with beacon hooks) -> closing note + Save to Pinterest -> More
   Collections (Card Fan cards) -> Footer (layout).
   Data: ARCHITECTURE model — posts{heroImages, blocks[]} resolved against
   the products library by lib/db.ts. ISR revalidate = 60 (§4.1). */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { HeroFan } from "@/components/HeroFan";
import { CardFan } from "@/components/CardFan";
import { Chip } from "@/components/Chip";
import { DisclosureBox } from "@/components/DisclosureBox";
import { ProductBlock } from "@/components/ProductBlock";
import { Button } from "@/components/Button";
import {
  getCollections,
  getLegalSettings,
  getPostBySlug,
  getPostsByCollection,
  getPublishedPosts,
  getSiteSettings,
} from "@/lib/db";
import { JsonLd } from "@/components/JsonLd";
import { blogPostingJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";

export const revalidate = 60;

const TINT_BG = {
  blush: "var(--c-blush)",
  lavender: "var(--c-lavender)",
  sage: "var(--c-sage)",
  card: "var(--c-card)",
  "primary-soft": "var(--c-primary-soft)",
} as const;

/* Prompt Pack promo: a second digital-product card shown mid-post on the
   same guide-extras posts as the kit CTA (see placement in the block loop
   below). Aimed at readers who run their own Pinterest account and need
   realistic home decor / garden images. */
// Live Gumroad listing (listed 2 Nov 2026) — this constant is the only
// place the URL lives.
const PROMPT_PACK_URL = "https://cozycanvasstudio.gumroad.com/l/igopxj";
const PROMPT_PACK_TITLE = "Running a Pinterest account of your own?";
const PROMPT_PACK_LINE =
  "If you post home decor or garden content, you know the hardest part is finding images that look real. This pack gives you 350 ready-to-use prompts for realistic home decor and gardening photos — picture the corner you want, create the image, post the pin.";
const PROMPT_PACK_LABEL = "Get the 350 Prompt Pack";

/* Per-post guide extras (category-model posts): the digital-product kit CTA
   shown mid-post (after blocks 4 and 8) and at the end, an honest trust note
   beside the first kit CTA, and a closing action line + engagement question
   after the end CTA. Only posts listed here render any of it. */
interface GuideExtras {
  kitTitle: string;
  kitLine: string;
  kitHref: string;
  kitLabel: string;
  trustLine: string;
  closingAction: string;
  closingQuestion: string;
}

const GUIDE_EXTRAS: Record<string, GuideExtras> = {
  "top-bedroom-products": {
    kitTitle: "Want the whole look in one ready kit?",
    kitLine:
      "The Home Decor Kit gathers the soft layers from guides like this one (the colors, textures and pieces that already work together), so you can recreate the look at home without hunting piece by piece.",
    kitHref: "https://cozycanvasstudio.gumroad.com/l/ictsf",
    kitLabel: "Get the Home Decor Kit",
    trustLine:
      "A quick honest note: the photos in this guide are inspiration looks, and each pick below is a close match we chose for that look. If you shop through our links it never costs you anything extra — it simply helps keep The Cozy Canvas going.",
    closingAction:
      "Ready to begin? Browse the picks above, or get the whole look in one go with the Home Decor Kit.",
    closingQuestion:
      "Which corner of your bedroom would you start with — the bed, the window light, or that one bare wall? Save this guide to your bedroom board and tell us on Pinterest.",
  },
  "top-living-room-products": {
    kitTitle: "Want the whole look in one ready kit?",
    kitLine:
      "The Home Decor Kit gathers the cozy layers from guides like this one (the colors, textures and pieces that already work together), so you can recreate the look at home without hunting piece by piece.",
    kitHref: "https://cozycanvasstudio.gumroad.com/l/ictsf",
    kitLabel: "Get the Home Decor Kit",
    trustLine:
      "A quick honest note: the photos in this guide are inspiration looks, and each pick below is a close match we chose for that look. If you shop through our links it never costs you anything extra — it simply helps keep The Cozy Canvas going.",
    closingAction:
      "Ready to begin? Browse the picks above, or get the whole look in one go with the Home Decor Kit.",
    closingQuestion:
      "Which corner of your living room would you start with — the sofa, the coffee table, or that one empty wall? Save this guide to your living room board and tell us on Pinterest.",
  },
  "top-vanity-products": {
    kitTitle: "Want the whole look in one ready kit?",
    kitLine:
      "The Home Decor Kit gathers the pretty, practical pieces from guides like this one (the colors, textures and little luxuries that already work together), so you can recreate the look at home without hunting piece by piece.",
    kitHref: "https://cozycanvasstudio.gumroad.com/l/ictsf",
    kitLabel: "Get the Home Decor Kit",
    trustLine:
      "A quick honest note: the photos in this guide are inspiration looks, and each pick below is a close match we chose for that look. If you shop through our links it never costs you anything extra — it simply helps keep The Cozy Canvas going.",
    closingAction:
      "Ready to begin? Browse the picks above, or get the whole look in one go with the Home Decor Kit.",
    closingQuestion:
      "If you could change one thing about your getting-ready corner first — the light, the mirror, or the clutter — which would it be? Save this guide to your vanity board and tell us on Pinterest.",
  },
  "cozy-desk-setup-finds": {
    kitTitle: "Want the whole setup in one ready bundle?",
    kitLine:
      "The Complete Bundle gathers the cozy essentials from guides like this one (home and desk pieces in colors and textures that already work together), so you can recreate the look at home without hunting piece by piece.",
    kitHref: "https://cozycanvasstudio.gumroad.com/l/tunog",
    kitLabel: "Get the Complete Bundle",
    trustLine:
      "A quick honest note: the photos in this guide are inspiration looks, and each pick below is a close match we chose for that look. If you shop through our links it never costs you anything extra — it simply helps keep The Cozy Canvas going.",
    closingAction:
      "Ready to begin? Browse the picks above, or get the whole look in one go with the Complete Bundle.",
    closingQuestion:
      "What would make your desk feel finished — the light, the chair, or finally hiding the cables? Save this guide to your desk board and tell us on Pinterest.",
  },
  "christmas-decor-finds": {
    kitTitle: "Gifting the whole cozy look?",
    kitLine:
      "The Complete Bundle gathers every Cozy Canvas kit in one place (the colors, textures and pieces that already work together), so you can hand someone a whole beautiful room as a gift, or recreate the look at home without hunting piece by piece.",
    kitHref: "https://cozycanvasstudio.gumroad.com/l/tunog",
    kitLabel: "Get the Complete Bundle",
    trustLine:
      "A quick honest note: the photos in this guide are inspiration looks, and each pick below is a close match we chose for that look. If you shop through our links it never costs you anything extra — it simply helps keep The Cozy Canvas going.",
    closingAction:
      "Ready to begin? Browse the picks above, or gift the whole look in one go with the Complete Bundle.",
    closingQuestion:
      "What goes up first at your home — the tree, the lights, or the wreath on the door? Save this guide to your Christmas board and tell us on Pinterest.",
  },
  "new-year-home-reset-essentials": {
    kitTitle: "Want the whole reset in one ready bundle?",
    kitLine:
      "The Complete Bundle gathers every Cozy Canvas kit in one place (the colors, textures and pieces that already work together), so you can reset the whole home at once, or recreate the look room by room without hunting piece by piece.",
    kitHref: "https://cozycanvasstudio.gumroad.com/l/tunog",
    kitLabel: "Get the Complete Bundle",
    trustLine:
      "A quick honest note: the photos in this guide are inspiration looks, and each pick below is a close match we chose for that look. If you shop through our links it never costs you anything extra — it simply helps keep The Cozy Canvas going.",
    closingAction:
      "Ready to begin? Browse the picks above, or get the whole reset in one go with the Complete Bundle.",
    closingQuestion:
      "Which room gets reset first at your home — the entryway, the pantry, or the closet? Save this guide to your New Year board and tell us on Pinterest.",
  },
  "top-10-valentine-gifts": {
    kitTitle: "Gifting the whole cozy look?",
    kitLine:
      "The Complete Bundle gathers every Cozy Canvas kit in one place (the colors, textures and pieces that already work together), so you can hand someone a whole beautiful room as a gift, or recreate the look at home without hunting piece by piece.",
    kitHref: "https://cozycanvasstudio.gumroad.com/l/tunog",
    kitLabel: "Get the Complete Bundle",
    trustLine:
      "A quick honest note: the photos in this guide are inspiration looks, and each pick below is a close match we chose for that look. If you shop through our links it never costs you anything extra — it simply helps keep The Cozy Canvas going.",
    closingAction:
      "Ready to begin? Browse the picks above, or gift the whole look in one go with the Complete Bundle.",
    closingQuestion:
      "What would you set up first — the roses, the candlelight, or the heart-shaped table? Save this guide to your Valentine board and tell us on Pinterest.",
  },
};

function KitCtaCard({ extras }: { extras: GuideExtras }) {
  return (
    <div
      className="rounded-[var(--r-lg)] p-6 md:p-8 text-center"
      style={{ background: "var(--c-primary-soft)", boxShadow: "var(--shadow-card-soft)" }}
    >
      <h3 className="font-serif text-[22px] md:text-[24px] font-semibold text-[var(--c-ink)] leading-[1.2] mb-2">
        {extras.kitTitle}
      </h3>
      <p className="text-[15px] leading-[1.6] text-[var(--c-ink-muted)] mb-5 max-w-[520px] mx-auto">
        {extras.kitLine}
      </p>
      <Button href={extras.kitHref} external>
        {extras.kitLabel}
      </Button>
    </div>
  );
}

/* Same card shell and styling as KitCtaCard — the prompt-pack promo sits in
   the same mid-post rhythm (see the block loop), just with its own copy and
   the single PROMPT_PACK_URL constant. */
function PromptPackCard() {
  return (
    <div
      className="rounded-[var(--r-lg)] p-6 md:p-8 text-center"
      style={{ background: "var(--c-primary-soft)", boxShadow: "var(--shadow-card-soft)" }}
    >
      <h3 className="font-serif text-[22px] md:text-[24px] font-semibold text-[var(--c-ink)] leading-[1.2] mb-2">
        {PROMPT_PACK_TITLE}
      </h3>
      <p className="text-[15px] leading-[1.6] text-[var(--c-ink-muted)] mb-5 max-w-[520px] mx-auto">
        {PROMPT_PACK_LINE}
      </p>
      <Button href={PROMPT_PACK_URL} external>
        {PROMPT_PACK_LABEL}
      </Button>
    </div>
  );
}

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

/* Stored SEO titles already end with "| The Cozy Canvas" (data convention
   in settings/posts); strip that suffix so the layout title template can
   re-apply it exactly once. */
function bareTitle(raw: string): string {
  return raw.replace(/\s*\|\s*The Cozy Canvas\s*$/, "");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  const title = bareTitle(post.seo.title || post.title);
  const description = post.seo.description || post.hook;
  const ogTitle = post.seo.title || post.title;
  const image = post.seo.ogImage || post.heroImages[0];
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: ogTitle,
      description,
      url: `/blog/${post.slug}`,
      publishedTime: new Date(post.createdAt).toISOString(),
      modifiedTime: new Date(post.updatedAt).toISOString(),
      images: [{ url: image, width: 1000, height: 1500, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [image],
    },
  };
}

function readingTime(post: {
  intro: string;
  closingNote: string;
  howToChoose?: string;
  resolvedBlocks: {
    description: string;
    product: { bestFor?: string; whyWeLike?: string; keepInMind?: string };
  }[];
}) {
  const words = [
    post.intro,
    post.closingNote,
    post.howToChoose ?? "",
    ...post.resolvedBlocks.flatMap((b) => [
      b.description,
      b.product.bestFor ?? "",
      b.product.whyWeLike ?? "",
      b.product.keepInMind ?? "",
    ]),
  ]
    .join(" ")
    .split(/\s+/).length;
  return Math.max(2, Math.round(words / 180));
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, legal, site, collections] = await Promise.all([
    getPostBySlug(slug),
    getLegalSettings(),
    getSiteSettings(),
    getCollections(),
  ]);
  if (!post) notFound();

  const related = post.collection
    ? (await getPostsByCollection(post.collection.id)).filter((p) => p.slug !== post.slug)
    : [];
  const moreCollections = collections
    .filter((c) => c.id !== post.collectionId)
    .slice(0, 3);
  const updated = new Date(post.updatedAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const pinSaveUrl = `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(
    `${process.env.SITE_URL || ""}/blog/${post.slug}`
  )}&description=${encodeURIComponent(post.title)}`;
  const extras = GUIDE_EXTRAS[post.slug];

  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
    ...(post.collection
      ? [{ name: post.collection.name, path: `/collections/${post.collection.slug}` }]
      : []),
    { name: post.title, path: `/blog/${post.slug}` },
  ];

  return (
    <article>
      <JsonLd data={blogPostingJsonLd(post, site)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      {/* HERO FAN on the post tint */}
      <section className="pt-[88px] md:pt-[104px] pb-8 px-4 md:px-6" style={{ background: TINT_BG[post.tint] }}>
        <div className="mx-auto w-full max-w-2xl">
          <HeroFan images={post.heroImages.map((src) => ({ src, alt: post.title }))} />
        </div>
      </section>

      <div className="mx-auto w-full max-w-2xl px-4 md:px-6">
        {/* TITLE BLOCK */}
        <header className="pt-8 text-center">
          <h1 className="font-serif text-[28px] md:text-[40px] font-semibold text-[var(--c-ink)] leading-[1.15]">
            {post.title}
          </h1>
          {post.hook && (
            <p className="font-serif italic text-[18px] leading-[1.4] text-[var(--c-ink-muted)] mt-3">
              {post.hook}
            </p>
          )}
          <div className="flex items-center justify-center gap-2.5 mt-5 flex-wrap">
            <span className="text-[13px] font-semibold text-[var(--c-ink)]">
              By {site.name}
            </span>
            {post.collection && (
              <Chip label={post.collection.name} href={`/collections/${post.collection.slug}`} />
            )}
            <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--c-ink-muted)]">
              <Clock className="w-3.5 h-3.5" /> {readingTime(post)} min read
            </span>
            <span className="text-[13px] text-[var(--c-ink-faint)]">Updated {updated}</span>
          </div>
        </header>

        {/* DISCLOSURE — always here, before the first product (§11.2) */}
        <DisclosureBox text={legal.disclosureText} className="mt-8" />

        {/* INTRO */}
        {post.intro && (
          <p className="text-[16px] leading-[1.7] text-[var(--c-ink)] mt-8">{post.intro}</p>
        )}

        {/* PRODUCT BLOCKS — one shared column rhythm: gap-10 between
            cards (the card itself uses gap-3 internally). Kit CTA after
            block 4 (with the trust note) and after block 8, Prompt Pack
            card after block 6 (between the two kit CTAs), for posts
            that have guide extras. */}
        <div className="mt-10 flex flex-col gap-10">
          {post.resolvedBlocks.map((block, i) => (
            <div key={block.product.id}>
              <ProductBlock block={block} index={i + 1} postSlug={post.slug} trackingId={post.trackingId} />
              {extras && i === 3 && (
                <>
                  <p className="text-[13px] leading-[1.6] italic text-[var(--c-ink-muted)] text-center max-w-[560px] mx-auto mt-10 mb-6">
                    {extras.trustLine}
                  </p>
                  <KitCtaCard extras={extras} />
                </>
              )}
              {extras && i === 5 && (
                <div className="mt-10">
                  <PromptPackCard />
                </div>
              )}
              {extras && i === 7 && (
                <div className="mt-10">
                  <KitCtaCard extras={extras} />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* HOW TO CHOOSE — short practical buying guidance near the end */}
        {post.howToChoose && (
          <section className="mt-12">
            <h2 className="font-serif text-[24px] md:text-[28px] font-semibold text-[var(--c-ink)] leading-[1.2]">
              How to choose
            </h2>
            <p className="text-[16px] leading-[1.7] text-[var(--c-ink)] mt-3">
              {post.howToChoose}
            </p>
          </section>
        )}

        {/* CLOSING + SAVE */}
        {post.closingNote && (
          <p className="text-[16px] leading-[1.7] text-[var(--c-ink)] mt-8">{post.closingNote}</p>
        )}
        <div className="flex justify-center mt-8 mb-4">
          <Button href={pinSaveUrl} external>
            Save to Pinterest
          </Button>
        </div>
        <p className="text-center text-[13px] text-[var(--c-ink-muted)] pb-12">
          Loved these corners?{" "}
          <a href={site.pinterestUrl} target="_blank" rel="noreferrer" className="text-[var(--c-primary)] font-semibold">
            Follow {site.name} on Pinterest
          </a>{" "}
          for daily cozy inspiration.
        </p>

        {/* END KIT CTA + CLOSING (guide-extras posts only): repeat the main
            action once, then one engagement question */}
        {extras && (
          <div className="pb-14">
            <div className="mb-10">
              <KitCtaCard extras={extras} />
            </div>
            <p className="text-center text-[16px] leading-[1.6] font-semibold text-[var(--c-ink)]">
              {extras.closingAction}
            </p>
            <p className="text-center text-[15px] leading-[1.6] text-[var(--c-ink-muted)] mt-3">
              {extras.closingQuestion}
            </p>
          </div>
        )}
      </div>

      {/* MORE COLLECTIONS */}
      {moreCollections.length > 0 && (
        <section className="py-14 px-4 md:px-8" style={{ background: "var(--c-lavender)" }}>
          <div className="max-w-[1200px] mx-auto">
            <h2 className="font-serif text-[28px] md:text-[36px] font-semibold text-[var(--c-ink)] leading-[1.15] mb-8 text-center">
              More Collections
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 max-w-[900px] mx-auto">
              {moreCollections.map((c) => (
                <Link key={c.id} href={`/collections/${c.slug}`} className="block no-underline">
                  <div className="rounded-[var(--r-lg)] p-4 pb-5 h-full" style={{ background: TINT_BG[c.tint], boxShadow: "var(--shadow-card-soft)" }}>
                    <CardFan images={c.coverImages.map((src) => ({ src, alt: c.name }))} />
                    <h3 className="font-serif text-[20px] font-semibold text-[var(--c-ink)] mt-4">{c.name}</h3>
                  </div>
                </Link>
              ))}
            </div>
            {related.length > 0 && (
              <p className="text-center mt-10 text-[14px] text-[var(--c-ink-muted)]">
                More in this collection:{" "}
                {related.map((p, i) => (
                  <span key={p.id}>
                    {i > 0 && " · "}
                    <Link href={`/blog/${p.slug}`} className="text-[var(--c-primary)] font-semibold">
                      {p.title}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </div>
        </section>
      )}
    </article>
  );
}
