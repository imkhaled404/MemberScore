import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { RoleCode } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      memberCode?: string | null;
      area?: string | null;
      roles: RoleCode[];
    };
  }
  interface User {
    id: string;
    name: string;
    email: string;
    memberCode?: string | null;
    area?: string | null;
    roles: RoleCode[];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    memberCode?: string | null;
    area?: string | null;
    roles: RoleCode[];
  }
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.trim().toLowerCase() },
          include: {
            roles: {
              include: { role: true },
            },
          },
        });

        if (!user || !user.isActive) {
          return null;
        }

        const valid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!valid) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          memberCode: user.memberCode,
          area: user.area,
          roles: user.roles.map((ur) => ur.role.code),
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.memberCode = user.memberCode;
        token.area = user.area;
        token.roles = user.roles;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        // Always refresh roles from DB so role changes take effect immediately
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: {
            id: true,
            name: true,
            email: true,
            memberCode: true,
            area: true,
            isActive: true,
            roles: { include: { role: true } },
          },
        });

        if (dbUser && dbUser.isActive) {
          session.user.id = dbUser.id;
          session.user.name = dbUser.name;
          session.user.email = dbUser.email;
          session.user.memberCode = dbUser.memberCode;
          session.user.area = dbUser.area;
          session.user.roles = dbUser.roles.map((ur) => ur.role.code);
        } else {
          session.user.id = token.id;
          session.user.roles = [];
        }
      }
      return session;
    },
  },
};
