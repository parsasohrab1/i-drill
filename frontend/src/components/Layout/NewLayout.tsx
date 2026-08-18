import { ReactNode, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Activity,
  BellRing,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  Eye,
  LayoutDashboard,
  LineChart,
  LogIn,
  Moon,
  Sun,
  Wrench,
  Target,
  Gauge,
  Radio,
  Settings,
  BarChart3,
  Box,
  Zap,
  FileText,
  Network,
  HardDrive,
  Package,
  Bot,
} from 'lucide-react'
import { useThemeMode } from '@/context/ThemeContext'
import { useUserRole, UserRole } from '@/context/RoleContext'
import NotificationBadge from '@/components/Notifications/NotificationBadge'
import DrillingRigIcon from '@/components/Logo/DrillingRigIcon'

interface LayoutProps {
  children: ReactNode
}

interface MenuItem {
  name: string
  path: string
  icon?: any
  roles: UserRole[]
  submenu?: MenuItem[]
}

interface MenuSection {
  title: string
  items: MenuItem[]
}

const ROLE_LABEL: Record<UserRole, string> = {
  viewer: 'Viewer',
  operator: 'Operator',
  engineer: 'Engineer',
  maintenance: 'Maintenance',
}

const menuSections: MenuSection[] = [
  {
    title: 'Display',
    items: [
      {
        name: 'display',
        path: '/display',
        icon: Eye,
        roles: ['viewer', 'operator', 'engineer', 'maintenance'],
        submenu: [
          { name: 'Gauge', path: '/display/gauge', icon: Gauge, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
          { name: 'SENSOR', path: '/display/sensor', icon: Radio, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
          { name: 'REAL_TIME_M', path: '/realtime', icon: Activity, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
        ],
      },
      { name: 'Checklist', path: '/checklist', icon: Target, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Alarm Systems', path: '/alarms', icon: BellRing, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Control', path: '/display/control', icon: Settings, roles: ['operator', 'engineer', 'maintenance'] },
      { name: 'Graph_Analysis', path: '/graph-analysis', icon: BarChart3, roles: ['engineer', 'maintenance'] },
      { name: '3D_Analysis_OP', path: '/3d-analysis', icon: Box, roles: ['engineer', 'maintenance'] },
      { name: 'REAL_TIME_OP', path: '/realtime', icon: Zap, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Reporting', path: '/reporting', icon: FileText, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Connection', path: '/connection', icon: Network, roles: ['engineer', 'maintenance'] },
      { name: 'Data Loggers', path: '/data-loggers', icon: HardDrive, roles: ['engineer', 'maintenance'] },
      { name: 'Databases', path: '/databases', icon: Database, roles: ['engineer', 'maintenance'] },
      { name: 'PDM / Preventive', path: '/pdm', icon: Package, roles: ['engineer', 'maintenance'] },
    ],
  },
  {
    title: 'Admin',
    items: [
      { name: 'Admin Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Engineer Dashboard', path: '/engineer', icon: Cpu, roles: ['engineer', 'maintenance'] },
    ],
  },
]

export default function NewLayout({ children }: LayoutProps) {
  const location = useLocation()
  const { mode, toggle } = useThemeMode()
  const { role, setRole } = useUserRole()
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isScrolled, setScrolled] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set())

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 12)
    handler()
    window.addEventListener('scroll', handler)
    return () => window.removeEventListener('scroll', handler)
  }, [])

  // Auto-expand menu if current path is in submenu
  useEffect(() => {
    menuSections.forEach((section) => {
      section.items.forEach((item) => {
        if (item.submenu) {
          const isInSubmenu = item.submenu.some((subItem) => {
            const normalizedPath = location.pathname === '/' ? '/dashboard' : location.pathname
            return normalizedPath === subItem.path || normalizedPath.startsWith(subItem.path + '/')
          })
          if (isInSubmenu) {
            setExpandedMenus((prev) => new Set(prev).add(item.path))
          }
        }
      })
    })
  }, [location.pathname])

  const filteredSections = useMemo(() => {
    return menuSections
      .map((section) => ({
        ...section,
        items: section.items
          .map((item) => ({
            ...item,
            submenu: item.submenu?.filter((subItem) => subItem.roles.includes(role)),
          }))
          .filter((item) => {
            if (item.submenu && item.submenu.length === 0) return false
            return item.roles.includes(role)
          }),
      }))
      .filter((section) => section.items.length > 0)
  }, [role])

  const currentRouteAllowed = useMemo(() => {
    const normalizedPath = location.pathname === '/' ? '/dashboard' : location.pathname
    return menuSections.some((section) =>
      section.items.some((item) => {
        if (item.path === normalizedPath && item.roles.includes(role)) return true
        if (item.submenu) {
          return item.submenu.some((subItem) => subItem.path === normalizedPath && subItem.roles.includes(role))
        }
        return false
      })
    )
  }, [location.pathname, role])

  const toggleMenu = (path: string) => {
    setExpandedMenus((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(path)) {
        newSet.delete(path)
      } else {
        newSet.add(path)
      }
      return newSet
    })
  }

  const isMenuActive = (item: MenuItem): boolean => {
    const normalizedPath = location.pathname === '/' ? '/dashboard' : location.pathname
    if (item.path === normalizedPath) return true
    if (item.submenu) {
      return item.submenu.some((subItem) => normalizedPath === subItem.path || normalizedPath.startsWith(subItem.path + '/'))
    }
    return false
  }

  const isSubmenuItemActive = (subItem: MenuItem): boolean => {
    const normalizedPath = location.pathname === '/' ? '/dashboard' : location.pathname
    return normalizedPath === subItem.path || normalizedPath.startsWith(subItem.path + '/')
  }

  return (
    <div className="min-h-screen bg-black transition-colors duration-300 flex flex-col">
      <header
        className={`sticky top-0 z-30 backdrop-blur bg-black/90 border-b border-slate-800 transition-shadow ${
          isScrolled ? 'shadow-lg shadow-slate-900/10' : ''
        }`}
      >
        <div className="mx-auto max-w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden rounded-lg border border-slate-700 p-2 text-white"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="toggle navigation"
            >
              <span className="sr-only">toggle menu</span>
              {isMobileMenuOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center text-white">
                <DrillingRigIcon size={24} className="text-white" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">i-Drill</div>
                <div className="text-xs text-gray-400">Intelligent Drilling Control System</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBadge />

            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="hidden sm:block bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
            >
              {Object.entries(ROLE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <button
              onClick={toggle}
              className="rounded-lg border border-gray-700 bg-gray-800 p-2 text-gray-300 hover:text-white"
              aria-label="toggle theme"
            >
              {mode === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button className="hidden md:flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-300 hover:text-white">
              <LogIn className="w-4 h-4" />
              Login / Switch User
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        <main className="flex-1 bg-black">
          <div className="h-full overflow-auto">
            {!currentRouteAllowed ? (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-900/20 px-6 py-10 text-center text-amber-200 m-6">
                <h2 className="text-xl font-bold mb-2">Access Denied</h2>
                <p className="text-sm">Current role ({ROLE_LABEL[role]}) does not have permission to view this section.</p>
              </div>
            ) : (
              children
            )}
          </div>
        </main>

        {/* Right Sidebar - i-Drill Style */}
        <aside
          className={`fixed top-[64px] bottom-0 right-0 z-20 lg:z-auto lg:relative lg:w-64 w-64 transform transition-transform duration-200 ${
            isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
          } lg:translate-x-0 bg-gradient-to-b from-[#8BC34A] to-[#689F38] border-l border-[#689F38]`}
        >
          <div className="h-full overflow-y-auto">
            {/* Sidebar Header */}
            <div className="bg-gradient-to-r from-[#7CB342] to-[#8BC34A] px-4 py-4 border-b border-[#689F38]">
              <div className="text-white font-bold text-lg">i-Drill</div>
              <div className="text-white/80 text-xs mt-1">Drilling Control System</div>
            </div>

            {/* Menu Items */}
            <div className="px-2 py-4 space-y-1">
              {filteredSections.map((section) => (
                <nav key={section.title} className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon
                    const isActive = isMenuActive(item)
                    const isExpanded = expandedMenus.has(item.path)
                    const hasSubmenu = item.submenu && item.submenu.length > 0
                    const itemClassName = `flex items-center justify-between rounded-lg px-3 py-2 text-sm text-white cursor-pointer transition-all ${
                      isActive
                        ? 'bg-[#558B2F] border-r-4 border-white'
                        : 'hover:bg-[#689F38]'
                    }`

                    return (
                      <div key={`${item.path}-${item.name}`}>
                        {hasSubmenu ? (
                          <div
                            onClick={() => toggleMenu(item.path)}
                            className={itemClassName}
                          >
                            <div className="flex items-center gap-3">
                              {Icon && <Icon className="w-4 h-4" />}
                              <span className="font-medium">{item.name}</span>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            />
                          </div>
                        ) : (
                          <Link
                            to={item.path}
                            onClick={() => setMobileMenuOpen(false)}
                            className={itemClassName}
                          >
                            <div className="flex items-center gap-3">
                              {Icon && <Icon className="w-4 h-4" />}
                              <span className="font-medium">{item.name}</span>
                            </div>
                          </Link>
                        )}

                        {/* Submenu */}
                        {hasSubmenu && isExpanded && (
                          <div className="ml-4 mt-1 space-y-1 border-l-2 border-white/30 pl-2">
                            {item.submenu?.map((subItem) => {
                              const SubIcon = subItem.icon
                              const isSubActive = isSubmenuItemActive(subItem)
                              return (
                                <Link
                                  key={subItem.path}
                                  to={subItem.path}
                                  onClick={() => setMobileMenuOpen(false)}
                                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white transition-all ${
                                    isSubActive
                                      ? 'bg-[#7CB342] font-semibold'
                                      : 'hover:bg-[#7CB342]/70 text-white/90'
                                  }`}
                                >
                                  {SubIcon && <SubIcon className="w-3 h-3" />}
                                  <span>{subItem.name}</span>
                                </Link>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </nav>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

