"use client";

import { useTheme } from "next-themes";
import { FiMoon, FiSun } from "react-icons/fi";

export function ThemeToggle() {
	const { resolvedTheme, setTheme } = useTheme();
	return (
		<button
			aria-label="Toggle theme"
			className="theme"
			onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
			title="Toggle theme"
			type="button"
		>
			<FiSun aria-hidden />
			<FiMoon aria-hidden />
		</button>
	);
}
