// 이미지 최적화를 허용할 호스트: 내 Supabase 프로젝트 주소만.
// ("*.supabase.co"로 열어두면 다른 사람의 Supabase 이미지도 이 서버가 대신 최적화해 주게 된다)
// .env.local / Vercel 환경변수는 next.config보다 먼저 읽힌다.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;
const supabaseHost = supabaseUrl?.hostname ?? "*.supabase.co";

// 로컬 서버(npm run dev:local)의 이미지는 최적화하지 않고 그대로 보여준다.
// (Next.js 16은 내부 주소의 이미지 최적화를 막는다)
const isLocalSupabase = supabaseUrl?.hostname === "127.0.0.1";

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: isLocalSupabase,
    remotePatterns: [
      {
        protocol: "https",
        hostname: supabaseHost,
        // 공개 버킷 이미지만. search를 생략했으므로 ?v=... 같은 쿼리스트링은 허용된다.
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  transpilePackages: ["lucide-react"],
  reactStrictMode: true,
};

export default nextConfig;
