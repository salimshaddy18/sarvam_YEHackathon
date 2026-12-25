import { ComingSoon } from "@/components/ui/ComingSoon";
import { getMessages } from "@/lib/i18n/server";

export default async function ReadingPage() {
  const { soon } = await getMessages();
  return <ComingSoon title={soon.readingTitle} text={soon.readingText} />;
}
