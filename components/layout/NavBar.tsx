"use client";

import Link from "next/link";

import { BlackCatLogo } from "../ui/Icons";

export default function NavBar() {
  return (
    <>
      <div className="flex flex-row justify-between items-center w-[1000px] m-auto p-6">
        <div className="flex flex-row items-center">
          <h1 className="text-4xl font-extrabold text-gray-800 tracking-tight font-sans">
            BlackCatAI
          </h1>
        </div>
      </div>
    </>
  );
}
