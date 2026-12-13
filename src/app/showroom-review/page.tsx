import { notFound } from "next/navigation";
import ShowroomReview from "./ShowroomReview";

export const metadata = { title: "Showroom review | Gautam Air Condition", robots: { index: false } };

export default function ReviewPage() {
  if (process.env.SHOWROOM_REVIEW !== "1") notFound();
  return <ShowroomReview />;
}
