"use client";

import { createAuthClient } from "better-auth/react";

// baseURL otomatis origin saat ini (path /api/auth).
export const authClient = createAuthClient();
