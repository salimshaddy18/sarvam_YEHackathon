import { ComingSoon } from "@/components/ui/ComingSoon";
import { getMessages } from "@/lib/i18n/server";

export default async function BattlePage() {
  const { soon } = await getMessages();
  return <ComingSoon title={soon.battleTitle} text={soon.battleText} />;
}
