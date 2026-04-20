import { Helmet } from "react-helmet-async";
import { CLIENT_URL } from "../config";

export const BlogSEO = ({ post }) => {
  if (!post) return null;

  const { seo } = post;

  const title =
    seo?.metaTitle || post.title;

  const description =
    seo?.metaDescription ||
    post.excerpt ||
    "";

  const keywords =
    seo?.keywords?.length
      ? seo.keywords.join(", ")
      : undefined;

  // IMPORTANT: Always normalize canonical
  const url = `${CLIENT_URL}/blog/${post.slug}`;

  const image = post.coverImage;

  const author =
    post.author?.name || "";

  const datePublished =
    post.publishedAt ||
    post.createdAt;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",

    headline: title,
    description: description,

    image: image
      ? [image]
      : undefined,

    author: author
      ? {
          "@type": "Person",
          name: author,
        }
      : undefined,

    datePublished: datePublished,

    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },

    url: url,
  };

  return (
    <Helmet>

      {/* Title */}
      <title>{title}</title>

      {/* Basic SEO */}
      <meta
        name="description"
        content={description}
      />

      {keywords && (
        <meta
          name="keywords"
          content={keywords}
        />
      )}

      {/* Canonical */}
      <link
        rel="canonical"
        href={url}
      />

      {/* Open Graph */}
      <meta
        property="og:title"
        content={title}
      />

      <meta
        property="og:description"
        content={description}
      />

      <meta
        property="og:type"
        content="article"
      />

      <meta
        property="og:url"
        content={url}
      />

      {image && (
        <meta
          property="og:image"
          content={image}
        />
      )}

      {/* Twitter */}
      <meta
        name="twitter:card"
        content="summary_large_image"
      />

      <meta
        name="twitter:title"
        content={title}
      />

      <meta
        name="twitter:description"
        content={description}
      />

      {image && (
        <meta
          name="twitter:image"
          content={image}
        />
      )}

      {/* JSON-LD */}
      <script type="application/ld+json">
        {JSON.stringify(jsonLd)}
      </script>

    </Helmet>
  );
};