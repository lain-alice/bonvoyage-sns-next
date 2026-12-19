import PostForm from "../components/PostForm";
import PostList from "../components/PostList";

export default function Main() {
  return (
    <main>
      <div className="sky-band flex h-28 items-end px-4 pb-4 md:h-40 md:px-12 md:pb-5">
        <h1 className="text-2xl font-extrabold text-white md:text-3xl">
          어서 오세요!
        </h1>
      </div>
      <div className="max-w-4xl px-4 md:px-12">
        <PostForm />
        <PostList emptyText="아직 게시글이 없어요. 첫 여행 이야기를 들려주세요!" />
      </div>
    </main>
  );
}
