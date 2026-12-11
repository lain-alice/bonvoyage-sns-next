import PostForm from "../components/PostForm";
import PostList from "../components/PostList";

export default function Main() {
  return (
    <main className="flex w-full md:w-3/4 2xl:w-1/3 px-4 py-12 md:py-24 min-h-screen flex-col items-center justify-center">
      <h2 className="font-bold text-xl lg:text-2xl text-sky-800 mb-6">
        어서 오세요!
      </h2>
      <PostForm />
      <PostList emptyText="아직 게시글이 없어요. 첫 여행 이야기를 들려주세요!" />
    </main>
  );
}
