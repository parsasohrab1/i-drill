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
  Layers,
  BookOpen,
} from 'lucide-react'
import { useThemeMode } from '@/context/ThemeContext'
import { useUserRole, UserRole } from '@/context/RoleContext'
import { useRigConfig, RIG_TYPES, OPERATION_TYPES, RigType, OperationType } from '@/context/RigConfigContext'
import { useI18n } from '@/i18n'
import NotificationBadge from '@/components/Notifications/NotificationBadge'
import { LanguageSwitcher } from '@/components/UI'
import DrillingRigIcon from '@/components/Logo/DrillingRigIcon'

interface LayoutProps {
  children: ReactNode
}

interface MenuItem {
  name: string
  labelKey: string
  path: string
  icon?: any
  roles: UserRole[]
  submenu?: MenuItem[]
}

interface MenuSection {
  titleKey: string
  items: MenuItem[]
}

const ROLE_LABEL_KEY: Record<UserRole, string> = {
  viewer: 'nav.roleViewer',
  operator: 'nav.roleOperator',
  engineer: 'nav.roleEngineer',
  maintenance: 'nav.roleMaintenance',
}

const RIG_TYPE_LABEL_KEY: Record<string, string> = {
  onshore: 'rigConfig.rigTypeOnshore',
  offshore: 'rigConfig.rigTypeOffshore',
  workover: 'rigConfig.rigTypeWorkover',
}

const OPERATION_TYPE_LABEL_KEY: Record<string, string> = {
  production: 'rigConfig.operationTypeProduction',
  workover: 'rigConfig.operationTypeWorkover',
  acidizing: 'rigConfig.operationTypeAcidizing',
  development: 'rigConfig.operationTypeDevelopment',
  observation: 'rigConfig.operationTypeObservation',
}

const menuSections: MenuSection[] = [
  {
    titleKey: 'nav.display',
    items: [
      {
        name: 'display',
        labelKey: 'nav.display',
        path: '/display',
        icon: Eye,
        roles: ['viewer', 'operator', 'engineer', 'maintenance'],
        submenu: [
          { name: 'Gauge', labelKey: 'nav.gauge', path: '/display/gauge', icon: Gauge, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
          { name: 'SENSOR', labelKey: 'nav.sensor', path: '/display/sensor', icon: Radio, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
          { name: 'REAL_TIME_M', labelKey: 'nav.realTimeMonitoring', path: '/realtime', icon: Activity, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
        ],
      },
      { name: 'Checklist', labelKey: 'nav.checklist', path: '/checklist', icon: Target, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Alarm Systems', labelKey: 'nav.alarmSystems', path: '/alarms', icon: BellRing, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Control', labelKey: 'nav.control', path: '/display/control', icon: Settings, roles: ['operator', 'engineer', 'maintenance'] },
      { name: 'Graph_Analysis', labelKey: 'nav.graphAnalysis', path: '/graph-analysis', icon: BarChart3, roles: ['engineer', 'maintenance'] },
      { name: '3D_Analysis_OP', labelKey: 'nav.analysis3d', path: '/3d-analysis', icon: Box, roles: ['engineer', 'maintenance'] },
      { name: 'REAL_TIME_OP', labelKey: 'nav.realTimeMonitoring', path: '/realtime', icon: Zap, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Reporting', labelKey: 'nav.reporting', path: '/reporting', icon: FileText, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Connection', labelKey: 'nav.connection', path: '/connection', icon: Network, roles: ['engineer', 'maintenance'] },
      { name: 'Data Loggers', labelKey: 'nav.dataLoggers', path: '/data-loggers', icon: HardDrive, roles: ['engineer', 'maintenance'] },
      { name: 'Databases', labelKey: 'nav.databases', path: '/databases', icon: Database, roles: ['engineer', 'maintenance'] },
      { name: 'PDM', labelKey: 'nav.pdm', path: '/pdm', icon: Package, roles: ['engineer', 'maintenance'] },
      { name: 'LWD/MWD', labelKey: 'nav.lwdMwd', path: '/lwd-mwd', icon: Layers, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Equipment', labelKey: 'nav.equipment', path: '/equipment', icon: Wrench, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'SCADA Raw Data', labelKey: 'nav.scadaData', path: '/scada-data', icon: Radio, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'User Guide', labelKey: 'nav.userGuide', path: '/user-guide', icon: BookOpen, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
    ],
  },
  {
    titleKey: 'nav.admin',
    items: [
      { name: 'Admin Dashboard', labelKey: 'nav.adminDashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['viewer', 'operator', 'engineer', 'maintenance'] },
      { name: 'Engineer Dashboard', labelKey: 'nav.engineerDashboard', path: '/engineer', icon: Cpu, roles: ['engineer', 'maintenance'] },
    ],
  },
]

export default function NewLayout({ children }: LayoutProps) {
  const location = useLocation()
  const { mode, toggle } = useThemeMode()
  const { role, setRole } = useUserRole()
  const { rigType, setRigType, operationType, setOperationType } = useRigConfig()
  const { t, isRTL } = useI18n()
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
                <div className="text-sm font-semibold text-white">{t('nav.appName')}</div>
                <div className="text-xs text-gray-400">{t('nav.tagline')}</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBadge />

            <select
              value={rigType}
              onChange={(e) => setRigType(e.target.value as RigType)}
              title={t('rigConfig.rigType')}
              className="hidden md:block bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
            >
              {RIG_TYPES.map((value) => (
                <option key={value} value={value}>
                  {t(RIG_TYPE_LABEL_KEY[value])}
                </option>
              ))}
            </select>

            <select
              value={operationType}
              onChange={(e) => setOperationType(e.target.value as OperationType)}
              title={t('rigConfig.operationType')}
              className="hidden md:block bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
            >
              {OPERATION_TYPES.map((value) => (
                <option key={value} value={value}>
                  {t(OPERATION_TYPE_LABEL_KEY[value])}
                </option>
              ))}
            </select>

            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="hidden sm:block bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
            >
              {Object.entries(ROLE_LABEL_KEY).map(([value, labelKey]) => (
                <option key={value} value={value}>
                  {t(labelKey)}
                </option>
              ))}
            </select>

            <LanguageSwitcher className="border border-gray-700 bg-gray-800 text-gray-300 hover:text-white hover:bg-gray-700" />

            <button
              onClick={toggle}
              className="rounded-lg border border-gray-700 bg-gray-800 p-2 text-gray-300 hover:text-white"
              aria-label="toggle theme"
            >
              {mode === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button className="hidden md:flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-300 hover:text-white">
              <LogIn className="w-4 h-4" />
              {t('nav.loginSwitchUser')}
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        <main className="flex-1 bg-black">
          <div className="h-full overflow-auto">
            {!currentRouteAllowed ? (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-900/20 px-6 py-10 text-center text-amber-200 m-6">
                <h2 className="text-xl font-bold mb-2">{t('nav.accessDenied')}</h2>
                <p className="text-sm">{t('nav.accessDeniedMessage', { role: t(ROLE_LABEL_KEY[role]) })}</p>
              </div>
            ) : (
              children
            )}
          </div>
        </main>

        {/* Sidebar - anchored to the "end" side (right in LTR, left in RTL)
            so it stays consistent with how the flex layout already mirrors
            main/aside order on desktop when the page direction changes. */}
        <aside
          className={`fixed top-[64px] bottom-0 end-0 z-20 lg:z-auto lg:relative lg:w-64 w-64 transform transition-transform duration-200 ${
            isMobileMenuOpen ? 'translate-x-0' : isRTL ? '-translate-x-full' : 'translate-x-full'
          } lg:translate-x-0 bg-gradient-to-b from-[#8BC34A] to-[#689F38] border-s border-[#689F38]`}
        >
          <div className="h-full overflow-y-auto">
            {/* Sidebar Header */}
            <div className="bg-gradient-to-r from-[#7CB342] to-[#8BC34A] px-4 py-4 border-b border-[#689F38]">
              <div className="text-white font-bold text-lg">{t('nav.appName')}</div>
              <div className="text-white/80 text-xs mt-1">{t('nav.tagline')}</div>
            </div>

            {/* Menu Items */}
            <div className="px-2 py-4 space-y-1">
              {filteredSections.map((section) => (
                <nav key={section.titleKey} className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon
                    const isActive = isMenuActive(item)
                    const isExpanded = expandedMenus.has(item.path)
                    const hasSubmenu = item.submenu && item.submenu.length > 0
                    const itemClassName = `flex items-center justify-between rounded-lg px-3 py-2 text-sm text-white cursor-pointer transition-all ${
                      isActive
                        ? 'bg-[#558B2F] border-e-4 border-white'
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
                              <span className="font-medium">{t(item.labelKey)}</span>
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
                              <span className="font-medium">{t(item.labelKey)}</span>
                            </div>
                          </Link>
                        )}

                        {/* Submenu */}
                        {hasSubmenu && isExpanded && (
                          <div className="ms-4 mt-1 space-y-1 border-s-2 border-white/30 ps-2">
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
                                  <span>{t(subItem.labelKey)}</span>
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

