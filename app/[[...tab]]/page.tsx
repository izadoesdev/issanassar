import { Library } from "../components/library";

export const dynamicParams = false;

export function generateStaticParams() {
	return [{ tab: [] }, { tab: ["games"] }, { tab: ["map"] }];
}

export default function Home() {
	return <Library />;
}
