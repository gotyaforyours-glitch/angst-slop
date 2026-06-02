import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...nextVitals,
  {
    ignores: ["convex/_generated/**"],
  },
];

export default eslintConfig;
