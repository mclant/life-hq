import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { Home, LogOut, Settings, Sparkles } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import type { Role } from "@/types/database";
import { getRoleAvatarSrc } from "@/features/team/role-avatar-assets";
import { getRoles } from "@/features/team/team-api";

export function AppShell({
  children,
  userId,
  userName,
  onSignOut,
}: {
  children: ReactNode;
  userEmail?: string;
  userId: string;
  userName: string;
  onSignOut: () => Promise<void>;
}) {
  const location = useLocation();
  const rolesQuery = useQuery({
    queryKey: ["roles", userId],
    queryFn: () => getRoles(userId),
  });
  const roles = rolesQuery.data ?? [];

  return (
    <SidebarProvider defaultOpen={false}>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Life HQ">
                <Link to="/">
                  <Sparkles />
                  <span>Life HQ</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarLink
                  icon={<Home />}
                  isActive={location.pathname === "/"}
                  label="Home"
                  to="/"
                />
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Agents</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {roles.map((role) => (
                  <AgentSidebarLink
                    key={role.id}
                    isActive={location.pathname === `/agents/${role.id}`}
                    role={role}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter>
          <SidebarMenu>
            <SidebarLink
              icon={<Settings />}
              isActive={location.pathname === "/settings"}
              label={userName}
              to="/settings"
            />
            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                tooltip="Sign out"
                onClick={onSignOut}
              >
                <LogOut />
                <span>Sign out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  );
}

function SidebarLink({
  icon,
  isActive,
  label,
  to,
}: {
  icon: ReactNode;
  isActive: boolean;
  label: string;
  to: "/" | "/settings";
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive} tooltip={label}>
        <Link to={to}>
          {icon}
          <span>{label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function AgentSidebarLink({
  isActive,
  role,
}: {
  isActive: boolean;
  role: Role;
}) {
  const avatarSrc = getRoleAvatarSrc(role);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        tooltip={role.agent_name}
        className="group-data-[collapsible=icon]:!p-1"
      >
        <Link to="/agents/$roleId" params={{ roleId: role.id }}>
          <AgentNavAvatar role={role} src={avatarSrc} />
          <span>{role.agent_name}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function AgentNavAvatar({ role, src }: { role: Role; src?: string }) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className="size-6 shrink-0 object-contain"
        aria-hidden="true"
      />
    );
  }

  return (
    <span
      className="avatar-frame grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold text-white"
      aria-hidden="true"
    >
      <span>{role.agent_name.slice(0, 1).toUpperCase()}</span>
    </span>
  );
}
