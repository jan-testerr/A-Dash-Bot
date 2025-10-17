"use client";

import { StackClientApp } from "@stackframe/stack";
import { stackUrls } from "./stack-urls";

export const stackClientApp = new StackClientApp({
  projectId: process.env.NEXT_PUBLIC_STACK_PROJECT_ID || "",
  publishableClientKey: process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY || "",
  tokenStore: "nextjs-cookie",
  urls: stackUrls,
});
