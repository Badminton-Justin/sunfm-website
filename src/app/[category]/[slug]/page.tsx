import { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { MDXRemote } from "next-mdx-remote/rsc";
import {
  getAllPosts,
  getPostBySlug,
  getRelatedPosts,
  categoryLabels,
} from "@/lib/blog";
import ProgressBar from "@/components/blog/ProgressBar";
import RelatedPosts from "@/components/blog/RelatedPosts";
import YouTubeEmbed from "@/components/blog/YouTubeEmbed";
import MDXImage from "@/components/blog/MDXImage";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TrackedCTALink from "@/components/TrackedCTALink";
import TrackedNavLink from "@/components/TrackedNavLink";
import TrackedMDXLink from "@/components/blog/TrackedMDXLink";
import { BlogProvider } from "@/components/BlogContext";
import { getPublicImageDims } from "@/lib/image-dims";

const mdxComponents = {
  YouTube: YouTubeEmbed,
  a: TrackedMDXLink,
  img: MDXImage,
};

interface Props {
  params: Promise<{ category: string; slug: string }>;
}

export async function generateStaticParams() {
  return getAllPosts().map((post) => ({
    category: post.category,
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, slug } = await params;
  const post = getPostBySlug(category, slug);
  if (!post) return {};

  const canonicalUrl = `https://www.sunfm.fitness/${category}/${slug}`;

  // Google shows ~60 characters of a title. Long conversational H1s get a
  // shorter `seoTitle`; the brand suffix is added only when it still fits.
  const searchTitle = post.seoTitle || post.title;
  const titleTag =
    searchTitle.length + " - SunFM".length <= 60 ? `${searchTitle} - SunFM` : searchTitle;

  return {
    title: titleTag,
    description: post.seoDescription || post.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      url: canonicalUrl,
      publishedTime: post.date,
      authors: [post.author],
      tags: post.tags,
      images: post.image
        ? [
            {
              url: `https://www.sunfm.fitness${post.image}`,
              width: 1200,
              height: 630,
              alt: post.imageAlt || post.title,
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: post.image ? [`https://www.sunfm.fitness${post.image}`] : [],
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { category, slug } = await params;
  const post = getPostBySlug(category, slug);

  if (!post) {
    notFound();
  }

  const formattedDate = new Date(post.date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const relatedPosts = getRelatedPosts(post);

  const wordCount = post.content.split(/\s+/).length;

  const heroDims = post.image ? await getPublicImageDims(post.image) : null;

  const youtubeMatches = [
    ...post.content.matchAll(/<YouTube\s+id="([^"]+)"\s+title="([^"]+)"\s*\/>/g),
  ];
  const videoLd =
    youtubeMatches.length > 0
      ? {
          "@context": "https://schema.org",
          "@graph": youtubeMatches.map(([, id, title]) => ({
            "@type": "VideoObject",
            name: title,
            description: `${title} — exercise demonstration referenced in "${post.title}" on Sun Functional Movement.`,
            thumbnailUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
            // No uploadDate on purpose. These are third-party YouTube embeds
            // and we don't have their real upload dates without the YouTube
            // Data API. Using post.date here made the same video report a
            // different upload date on every post that embeds it. Google
            // wants this field for video rich results; an absent field beats
            // a false one. Add it back only with real per-video dates.
            embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
            publisher: {
              "@type": "Organization",
              name: "Sun Functional Movement",
              logo: {
                "@type": "ImageObject",
                url: "https://www.sunfm.fitness/images/logo.png",
              },
            },
          })),
        }
      : null;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://www.sunfm.fitness",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: categoryLabels[category] || category,
        item: `https://www.sunfm.fitness/${category}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
      },
    ],
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.updated || post.date,
    wordCount,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://www.sunfm.fitness/${category}/${slug}`,
    },
    image: post.image
      ? {
          "@type": "ImageObject",
          url: `https://www.sunfm.fitness${post.image}`,
          width: 1200,
          height: 630,
        }
      : undefined,
    author: {
      "@type": "Person",
      name: post.author,
      url: "https://www.sunfm.fitness/team/jeffrey-sun",
      jobTitle: "ACE-Certified Personal Trainer",
      sameAs: [
        "https://www.instagram.com/sunfunctionalmovement/",
        "https://www.yelp.com/biz/sun-functional-movement-san-jose",
        "https://maps.app.goo.gl/LjyryqUBDdHvsxom6",
        "https://www.linkedin.com/company/sun-functional-movement",
      ],
    },
    publisher: {
      "@type": "Organization",
      name: "Sun Functional Movement",
      logo: {
        "@type": "ImageObject",
        url: "https://www.sunfm.fitness/images/logo.png",
        width: 512,
        height: 512,
      },
      sameAs: [
        "https://www.instagram.com/sunfunctionalmovement/",
        "https://www.yelp.com/biz/sun-functional-movement-san-jose",
        "https://maps.app.goo.gl/LjyryqUBDdHvsxom6",
        "https://www.linkedin.com/company/sun-functional-movement",
      ],
    },
  };

  return (
    <BlogProvider slug={slug} category={category}>
      <Header />
      <ProgressBar />
      <main className="min-h-screen bg-[#EEEADA]">

        <article className="max-w-[680px] mx-auto px-4 sm:px-6 py-12 md:py-16">
          {/* Back link */}
          <TrackedNavLink
            href="/blog"
            section="blog_post_back_link"
            linkText="Back to Blog"
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-[#CB4538] transition-colors mb-6"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to Blog
          </TrackedNavLink>

          {/* Article header card */}
          <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-10 mb-8">
            {/* Category pill */}
            <TrackedNavLink
              href={`/${post.category}`}
              section="blog_post_category_pill"
              linkText={categoryLabels[post.category] || post.category}
              className="inline-block bg-[#FFD140] text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide mb-5 hover:bg-[#FFD140]/80 transition-colors"
            >
              {categoryLabels[post.category] || post.category}
            </TrackedNavLink>

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl md:text-[42px] font-bold leading-tight mb-6">
              {post.title}
            </h1>

            {/* Author bio */}
            <div className="flex items-start gap-4 pt-6 border-t border-gray-100">
              <Image
                src="/images/jeffrey-sun-avatar.jpg"
                alt={post.author}
                width={48}
                height={48}
                className="w-12 h-12 rounded-full object-cover flex-shrink-0"
              />
              <div>
                <p className="text-black font-semibold">
                  {post.author}
                  <span className="font-normal text-gray-500">, ACE-CPT</span>
                </p>
                <p className="text-gray-500 text-sm">
                  {formattedDate} &middot; {post.readTime} min read
                </p>
                <p className="text-gray-600 text-sm mt-1">
                  ACE-certified personal trainer specializing in functional
                  movement, mobility, and strength training for busy
                  professionals in San Jose and the Bay Area.
                </p>
                <TrackedCTALink
                  href="/#apply"
                  section="blog_post_author_bio"
                  buttonText="Book a free consultation"
                  className="inline-block mt-2 text-sm font-semibold text-[#CB4538] hover:underline"
                >
                  Book a free consultation &rarr;
                </TrackedCTALink>
              </div>
            </div>
          </div>

          {/* Hero image */}
          {post.image && heroDims && (
            <div className="mb-8 rounded-2xl overflow-hidden shadow-sm">
              <Image
                src={post.image}
                alt={post.imageAlt || post.title}
                width={heroDims.width}
                height={heroDims.height}
                priority
                sizes="(max-width: 680px) 100vw, 680px"
                className="w-full h-auto"
              />
            </div>
          )}

          {/* Article body */}
          <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-10">
            <div className="prose prose-lg max-w-none prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4 prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3 prose-headings:font-bold prose-headings:text-black prose-p:text-gray-700 prose-p:text-lg prose-p:leading-[1.8] prose-li:text-gray-700 prose-li:text-lg prose-a:text-[#CB4538] prose-a:no-underline hover:prose-a:underline prose-blockquote:border-l-[#FFD140] prose-blockquote:border-l-4 prose-blockquote:text-gray-600 prose-img:rounded-xl prose-strong:text-black prose-code:bg-gray-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:before:content-none prose-code:after:content-none prose-hr:my-8">
              <MDXRemote source={post.content} components={mdxComponents} />
            </div>
          </div>

          {/* CTA */}
          <div className="mt-12 text-center bg-white rounded-2xl shadow-md p-8">
            <h2 className="text-xl font-bold mb-2">
              Ready to train smarter?
            </h2>
            <p className="text-gray-600 mb-5 text-sm max-w-md mx-auto">
              Get a personalized program built around your goals, your body,
              and your schedule.
            </p>
            <TrackedCTALink
              href="/#apply"
              section="blog_post_footer_cta"
              buttonText="Book Your Free Consultation"
              className="btn-primary inline-block text-sm"
            >
              Book Your Free Consultation
            </TrackedCTALink>
          </div>

          {/* Related posts */}
          <RelatedPosts posts={relatedPosts} />
        </article>

        {/* JSON-LD */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
        {videoLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(videoLd) }}
          />
        )}
        {post.faq && post.faq.length > 0 && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: post.faq.map((q) => ({
                  "@type": "Question",
                  name: q.question,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: q.answer,
                  },
                })),
              }),
            }}
          />
        )}
      </main>
      <Footer />
    </BlogProvider>
  );
}
