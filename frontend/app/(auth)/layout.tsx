import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="light bg-[#f6faf7] text-[#10251a] min-h-screen selection:bg-[#eaf7ef] selection:text-[#087753]"
      style={{ colorScheme: "light" }}
    >
      {children}
    </div>
  );
}
