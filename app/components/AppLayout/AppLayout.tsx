import {
  AppShell,
  Group,
  NavLink,
  Title,
  useMantineColorScheme,
  ActionIcon,
  Burger,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Outlet, useLocation, useNavigate } from "react-router";
import { IconSun, IconMoon, IconLayoutGrid, IconChartBar, IconPackage } from "@tabler/icons-react";

type NavItem = {
  label: string;
  to: string;
  icon: React.ReactNode;
};

const navItems: NavItem[] = [
  { label: "Tracker", to: "/", icon: <IconLayoutGrid size={20} /> },
  { label: "Items", to: "/items", icon: <IconPackage size={20} /> },
  { label: "Reports", to: "/reports", icon: <IconChartBar size={20} /> },
];

export function AppLayout() {
  const [opened, { toggle }] = useDisclosure();
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 200,
        breakpoint: "sm",
        collapsed: { mobile: !opened },
      }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Title order={3}>Nutri</Title>
          </Group>
          <ActionIcon
            variant="subtle"
            size="lg"
            onClick={() => toggleColorScheme()}
            aria-label="Toggle color scheme"
          >
            {colorScheme === "dark" ? <IconSun size={20} /> : <IconMoon size={20} />}
          </ActionIcon>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="xs">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            label={item.label}
            leftSection={item.icon}
            active={location.pathname === item.to}
            onClick={() => {
              navigate(item.to);
              if (opened) toggle();
            }}
            style={{ borderRadius: 4 }}
          />
        ))}
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
