
import { useState, useEffect, useCallback } from 'react'
import { supabase } from './lib/supabase'
import {
  LayoutDashboard,
  Film,
  ListVideo,
  Users,
  Settings,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  ArrowLeft,
  Crown,
  Search,
  X,
  CreditCard,
  BarChart3
} from 'lucide-react'

function Admin({ onBack, onLogout }) {
  const [activeSection, setActiveSection] = useState('dashboard')
  const [analyticsYear, setAnalyticsYear] = useState('2026')

  // Main data
  const [animeList, setAnimeList] = useState([])
  const [episodeList, setEpisodeList] = useState([])
  const [users, setUsers] = useState([])


  // Loading states
  const [loading, setLoading] = useState(false)
  const [episodeLoading, setEpisodeLoading] = useState(false)
  const [usersLoading, setUsersLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  // Search
  const [animeSearch, setAnimeSearch] = useState('')
  const [episodeSearch, setEpisodeSearch] = useState('')
  const [userSearch, setUserSearch] = useState('')

  // Anime form
  const [showAnimeForm, setShowAnimeForm] = useState(false)
  const [editingAnime, setEditingAnime] = useState(null)
  const [animeTitle, setAnimeTitle] = useState('')
  const [animeSynopsis, setAnimeSynopsis] = useState('')
  const [animePoster, setAnimePoster] = useState('')
  const [animeBanner, setAnimeBanner] = useState('')
  const [animeYear, setAnimeYear] = useState('')
  const [animeRating, setAnimeRating] = useState('')
  const [animeFeatured, setAnimeFeatured] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Episode form and separate list filter
  const [selectedAnimeId, setSelectedAnimeId] = useState('')
  const [episodeFilterAnimeId, setEpisodeFilterAnimeId] = useState('')
  const [editingEpisode, setEditingEpisode] = useState(null)
  const [episodeNumber, setEpisodeNumber] = useState('')
  const [episodeTitle, setEpisodeTitle] = useState('')
  const [episodeVideoUrl, setEpisodeVideoUrl] = useState('')
  const [episodeSaving, setEpisodeSaving] = useState(false)
  const [episodeError, setEpisodeError] = useState('')

  // User management
  const [userError, setUserError] = useState('')
  const [userPlanChanges, setUserPlanChanges] = useState({})
  const [updatingUserId, setUpdatingUserId] = useState(null)
  // Payment request management
const [paymentRequests, setPaymentRequests] = useState([])
const [paymentsLoading, setPaymentsLoading] = useState(false)
const [paymentError, setPaymentError] = useState('')
const [reviewingPaymentId, setReviewingPaymentId] = useState(null)

  

  const makeSlug = (title) =>
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

  // -------------------------
  // DATA FETCHING
  // -------------------------

  const fetchAnime = useCallback(async () => {
    setLoading(true)

    const { data, error } = await supabase
      .from('anime')
      .select('*')
      .order('title', { ascending: true })

    if (error) {
      console.error('Fetch anime error:', error)
      alert('Could not load anime: ' + error.message)
    } else {
      setAnimeList(data ?? [])
    }

    setLoading(false)
  }, [])

  const fetchEpisodes = useCallback(async () => {
    setEpisodeLoading(true)

    const { data, error } = await supabase
      .from('episodes')
      .select('*')
      .order('episode_number', { ascending: true })

    if (error) {
      console.error('Fetch episodes error:', error)
      setEpisodeError(error.message)
    } else {
      setEpisodeList(data ?? [])
      setEpisodeError('')
    }

    setEpisodeLoading(false)
  }, [])

  // Users are loaded through the secure Edge Function.
  const fetchUsers = useCallback(async () => {
    setUsersLoading(true)
    setUserError('')

    const { data, error } = await supabase.functions.invoke('admin-users')

    if (error) {
      console.error('Fetch users error:', error)
      setUserError(
        error.message || 'Could not load users. Please check your admin access.'
      )
      setUsersLoading(false)
      return
    }

    if (data?.error) {
      setUserError(data.error)
      setUsersLoading(false)
      return
    }

    setUsers(data?.users ?? [])
    setUserPlanChanges({})
    setUsersLoading(false)
  }, [])

    // Load customer payment requests.
  const fetchPaymentRequests = useCallback(async () => {
    setPaymentsLoading(true)
    setPaymentError('')

    const { data, error } = await supabase
      .from('payment_requests')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Fetch payment requests error:', error)
      setPaymentError(error.message)
    } else {
      setPaymentRequests(data ?? [])
    }

    setPaymentsLoading(false)
  }, [])


  // Approve or reject a customer payment.
  async function handleReviewPayment(payment, decision) {
    const action = decision === 'approved' ? 'approve' : 'reject'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this payment?`
    )

    if (!confirmed) return

    setReviewingPaymentId(payment.id)
    setPaymentError('')

    const { data, error } = await supabase.rpc(
      'admin_review_payment',
      {
        p_payment_id: payment.id,
        p_decision: decision
      }
    )

    if (error || data?.success !== true) {
      setPaymentError(
        error?.message || 'Could not process this payment.'
      )
      setReviewingPaymentId(null)
      return
    }

    await Promise.all([
      fetchPaymentRequests(),
      fetchUsers()
    ])

    setReviewingPaymentId(null)

    alert(
      decision === 'approved'
        ? 'Payment approved! Subscription activated.'
        : 'Payment rejected.'
    )
  }

  // Open a private payment receipt securely.
  async function handleViewReceipt(payment) {
    if (!payment.receipt_url) {
      alert('No receipt was uploaded for this payment.')
      return
    }

    const { data, error } = await supabase.storage
      .from('payment-receipts')
      .createSignedUrl(payment.receipt_url, 60)

    if (error) {
      alert('Could not open receipt: ' + error.message)
      return
    }

    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }


  // Load all dashboard data when Admin opens.
  useEffect(() => {
  fetchAnime()
  fetchEpisodes()
  fetchUsers()
  fetchPaymentRequests()
}, [fetchAnime, fetchEpisodes, fetchUsers, fetchPaymentRequests])

  async function refreshDashboard() {
    setRefreshing(true)

    await Promise.all([
  fetchAnime(),
  fetchEpisodes(),
  fetchUsers(),
  fetchPaymentRequests()
])

    setRefreshing(false)
  }

  // -------------------------
  // ANIME MANAGEMENT
  // -------------------------

  function resetAnimeForm() {
    setEditingAnime(null)
    setAnimeTitle('')
    setAnimeSynopsis('')
    setAnimePoster('')
    setAnimeBanner('')
    setAnimeYear('')
    setAnimeRating('')
    setAnimeFeatured(false)
    setFormError('')
    setShowAnimeForm(false)
  }

  function startEditAnime(anime) {
    setEditingAnime(anime)
    setAnimeTitle(anime.title || '')
    setAnimeSynopsis(anime.synopsis || '')
    setAnimePoster(anime.poster_url || '')
    setAnimeBanner(anime.banner_url || '')
    setAnimeYear(anime.release_year || '')
    setAnimeRating(anime.rating ?? '')
    setAnimeFeatured(anime.featured || false)
    setFormError('')
    setShowAnimeForm(true)
  }

  async function handleSaveAnime(e) {
    e.preventDefault()
    setFormError('')

    if (!animeTitle.trim()) {
      setFormError('Please enter an anime title.')
      return
    }

    if (animeRating !== '' && (
      Number(animeRating) < 0 || Number(animeRating) > 10
    )) {
      setFormError('Rating must be between 0 and 10.')
      return
    }

    setSaving(true)

    const animeData = {
      title: animeTitle.trim(),
      slug: makeSlug(animeTitle),
      synopsis: animeSynopsis,
      poster_url: animePoster.trim() || null,
      banner_url: animeBanner.trim() || null,
      release_year: animeYear ? Number(animeYear) : null,
      rating: animeRating !== '' ? Number(animeRating) : null,
      featured: animeFeatured
    }

    const result = editingAnime
      ? await supabase
          .from('anime')
          .update(animeData)
          .eq('id', editingAnime.id)
          .select()
          .single()
      : await supabase
          .from('anime')
          .insert(animeData)
          .select()
          .single()

    if (result.error) {
      console.error('Save anime error:', result.error)
      setFormError(result.error.message)
      setSaving(false)
      return
    }

    if (editingAnime) {
      setAnimeList((previous) =>
        previous.map((anime) =>
          anime.id === editingAnime.id ? result.data : anime
        ).sort((a, b) => a.title.localeCompare(b.title))
      )
    } else {
      setAnimeList((previous) =>
        [...previous, result.data].sort((a, b) =>
          a.title.localeCompare(b.title)
        )
      )
    }

    const wasEditing = Boolean(editingAnime)

    resetAnimeForm()
    setSaving(false)

    alert(wasEditing ? 'Anime updated successfully!' : 'Anime added successfully!')
  }

  async function handleDeleteAnime(animeId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this anime? Related episodes may also be affected.'
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('anime')
      .delete()
      .eq('id', animeId)

    if (error) {
      console.error('Delete anime error:', error)
      alert('Could not delete anime: ' + error.message)
      return
    }

    setAnimeList((previous) =>
      previous.filter((anime) => anime.id !== animeId)
    )

    setEpisodeList((previous) =>
      previous.filter((episode) => episode.anime_id !== animeId)
    )

    if (selectedAnimeId === animeId) {
      setSelectedAnimeId('')
    }

    if (episodeFilterAnimeId === animeId) {
      setEpisodeFilterAnimeId('')
    }

    alert('Anime deleted successfully!')
  }

  // -------------------------
  // EPISODE MANAGEMENT
  // -------------------------

  function resetEpisodeForm() {
    setEditingEpisode(null)
    setSelectedAnimeId('')
    setEpisodeNumber('')
    setEpisodeTitle('')
    setEpisodeVideoUrl('')
    setEpisodeError('')
  }

  function startEditEpisode(episode) {
    setSelectedAnimeId(episode.anime_id)
    setEditingEpisode(episode)
    setEpisodeNumber(String(episode.episode_number))
    setEpisodeTitle(episode.title || '')
    setEpisodeVideoUrl(episode.video_url || '')
    setEpisodeError('')
  }

  async function handleSaveEpisode() {
    setEpisodeError('')

    if (!selectedAnimeId) {
      setEpisodeError('Please select an anime.')
      return
    }

    if (!episodeNumber || !Number.isInteger(Number(episodeNumber)) || Number(episodeNumber) < 1) {
      setEpisodeError('Please enter a valid whole episode number.')
      return
    }

    if (!episodeTitle.trim()) {
      setEpisodeError('Please enter an episode title.')
      return
    }

    if (!episodeVideoUrl.trim()) {
      setEpisodeError('Please enter a video URL.')
      return
    }

    try {
      new URL(episodeVideoUrl.trim())
    } catch {
      setEpisodeError('Please enter a valid video URL.')
      return
    }

    setEpisodeSaving(true)

    const episodeData = {
      anime_id: selectedAnimeId,
      episode_number: Number(episodeNumber),
      title: episodeTitle.trim(),
      video_url: episodeVideoUrl.trim()
    }

    const result = editingEpisode
      ? await supabase
          .from('episodes')
          .update(episodeData)
          .eq('id', editingEpisode.id)
          .select()
          .single()
      : await supabase
          .from('episodes')
          .insert(episodeData)
          .select()
          .single()

    if (result.error) {
      console.error('Save episode error:', result.error)
      setEpisodeError(result.error.message)
      setEpisodeSaving(false)
      return
    }

    if (editingEpisode) {
      setEpisodeList((previous) =>
        previous
          .map((episode) =>
            episode.id === editingEpisode.id ? result.data : episode
          )
          .sort((a, b) => a.episode_number - b.episode_number)
      )
    } else {
      setEpisodeList((previous) =>
        [...previous, result.data].sort(
          (a, b) => a.episode_number - b.episode_number
        )
      )
    }

    const wasEditing = Boolean(editingEpisode)

    resetEpisodeForm()
    setEpisodeSaving(false)

    alert(wasEditing ? 'Episode updated successfully!' : 'Episode added successfully!')
  }

  async function handleDeleteEpisode(episodeId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this episode?'
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('episodes')
      .delete()
      .eq('id', episodeId)

    if (error) {
      console.error('Delete episode error:', error)
      alert('Could not delete episode: ' + error.message)
      return
    }

    setEpisodeList((previous) =>
      previous.filter((episode) => episode.id !== episodeId)
    )

    if (editingEpisode?.id === episodeId) {
      resetEpisodeForm()
    }

    alert('Episode deleted successfully!')
  }

  // -------------------------
  // USER AND SUBSCRIPTION MANAGEMENT
  // -------------------------

  function getUserPlan(user) {
    const subscription = user.subscription

    if (!subscription || subscription.status !== 'active') {
      return 'free'
    }

    if (
      subscription.expires_at &&
      new Date(subscription.expires_at) < new Date()
    ) {
      return 'free'
    }

    return subscription.plan || 'free'
  }

  async function handleUpdateUserPlan(user) {
    const newPlan = userPlanChanges[user.id] || getUserPlan(user)

    setUpdatingUserId(user.id)
    setUserError('')

    const { data, error } = await supabase.functions.invoke('admin-users', {
      method: 'PATCH',
      body: {
        user_id: user.id,
        plan: newPlan,
        expires_at: null
      }
    })

    if (error) {
      console.error('Update subscription error:', error)
      setUserError(error.message || 'Could not update subscription.')
      setUpdatingUserId(null)
      return
    }

    if (data?.error) {
      setUserError(data.error)
      setUpdatingUserId(null)
      return
    }

    setUsers((previous) =>
      previous.map((item) =>
        item.id === user.id
          ? { ...item, subscription: data.subscription }
          : item
      )
    )

    setUserPlanChanges((previous) => {
      const updated = { ...previous }
      delete updated[user.id]
      return updated
    })

    setUpdatingUserId(null)
    alert('User subscription updated successfully!')
  }

  // -------------------------
  // DASHBOARD STATISTICS
  // -------------------------

  const totalEpisodes = episodeList.length
  const totalAnime = animeList.length
  const totalUsers = users.length

  const totalSubscriptions = users.filter(
    (user) =>
      user.subscription?.status === 'active' &&
      (!user.subscription.expires_at ||
        new Date(user.subscription.expires_at) >= new Date())
  ).length

  const freeUsers = users.filter(
    (user) => getUserPlan(user) === 'free'
  ).length

  const standardUsers = users.filter(
    (user) => getUserPlan(user) === 'standard'
  ).length

  const premiumUsers = users.filter(
    (user) => getUserPlan(user) === 'premium'
  ).length

  
  // -------------------------
  // ANALYTICS DATA
  // -------------------------

  // These are fictional, industry-inspired demonstration figures.
  // They are NOT actual Crunchyroll, Netflix, or LOXADA historical records.
  const demoAnalytics = {
    2023: {
      users: [12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 34, 40],
      payments: [2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8],
      revenue: [598, 598, 897, 897, 1196, 1196, 1495, 1495, 1794, 1794, 2093, 2392]
    },
    2024: {
      users: [35, 38, 42, 45, 48, 52, 56, 60, 64, 68, 74, 82],
      payments: [7, 8, 8, 9, 10, 10, 11, 12, 13, 14, 15, 17],
      revenue: [2093, 2392, 2392, 2691, 2990, 2990, 3289, 3588, 3887, 4186, 4485, 5083]
    },
    2025: {
      users: [70, 76, 82, 88, 95, 102, 110, 118, 126, 135, 145, 158],
      payments: [14, 15, 16, 18, 19, 20, 22, 24, 25, 27, 29, 32],
      revenue: [4186, 4485, 4784, 5382, 5681, 5980, 6578, 7176, 7475, 8073, 8671, 9568]
    }
  }

  const selectedYearNumber = Number(analyticsYear)
  const isDemoYear = selectedYearNumber >= 2023 && selectedYearNumber <= 2025

  const yearlyUsers = users.filter((user) => {
    if (!user.created_at) return false
    return new Date(user.created_at).getFullYear() === selectedYearNumber
  })

  const yearlyPaymentRequests = paymentRequests.filter((payment) => {
    if (!payment.created_at) return false
    return new Date(payment.created_at).getFullYear() === selectedYearNumber
  })

  const yearlyApprovedPayments = yearlyPaymentRequests.filter(
    (payment) => payment.status === 'approved'
  )

  const yearlyRevenue = yearlyApprovedPayments.reduce(
    (total, payment) => total + (Number(payment.amount) || 0),
    0
  )

  const analyticsMonths = Array.from({ length: 12 }, (_, index) => {
    if (isDemoYear) {
      const demo = demoAnalytics[selectedYearNumber]

      return {
        label: new Date(selectedYearNumber, index, 1).toLocaleString('en', {
          month: 'short'
        }),
        users: demo.users[index],
        payments: demo.payments[index],
        revenue: demo.revenue[index]
      }
    }

    const monthUsers = yearlyUsers.filter(
      (user) => new Date(user.created_at).getMonth() === index
    )

    const monthPayments = yearlyApprovedPayments.filter(
      (payment) => new Date(payment.created_at).getMonth() === index
    )

    return {
      label: new Date(selectedYearNumber, index, 1).toLocaleString('en', {
        month: 'short'
      }),
      users: monthUsers.length,
      payments: monthPayments.length,
      revenue: monthPayments.reduce(
        (total, payment) => total + (Number(payment.amount) || 0),
        0
      )
    }
  })

  const displayedYearlyUsers = isDemoYear
    ? analyticsMonths.reduce((total, month) => total + month.users, 0)
    : yearlyUsers.length

  const displayedYearlyPayments = isDemoYear
    ? analyticsMonths.reduce((total, month) => total + month.payments, 0)
    : yearlyApprovedPayments.length

  const displayedYearlyRevenue = isDemoYear
    ? analyticsMonths.reduce((total, month) => total + month.revenue, 0)
    : yearlyRevenue

  const maxMonthlyUsers = Math.max(
    1,
    ...analyticsMonths.map((month) => month.users)
  )

  const maxMonthlyRevenue = Math.max(
    1,
    ...analyticsMonths.map((month) => month.revenue)
  )


  const filteredAnime = animeList.filter((anime) =>
    anime.title?.toLowerCase().includes(animeSearch.toLowerCase())
  )

  const filteredEpisodes = episodeList.filter((episode) => {
    const matchesAnime =
      !episodeFilterAnimeId || episode.anime_id === episodeFilterAnimeId

    const animeName = animeList.find(
      (anime) => anime.id === episode.anime_id
    )?.title || ''

    const matchesSearch =
      episode.title?.toLowerCase().includes(episodeSearch.toLowerCase()) ||
      animeName.toLowerCase().includes(episodeSearch.toLowerCase())

    return matchesAnime && matchesSearch
  })

  const filteredUsers = users.filter((user) =>
    user.email?.toLowerCase().includes(userSearch.toLowerCase())
  )

  const navigation = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'anime', label: 'Manage Anime', icon: Film },
    { id: 'episodes', label: 'Manage Episodes', icon: ListVideo },
    { id: 'users', label: 'Users & Subscriptions', icon: Users },
    { id: 'payments', label: 'Payment Requests', icon: CreditCard },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings }
  ]

  // -------------------------
  // PAGE
  // -------------------------

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h2>LOXADA ADMIN</h2>

        <nav>
          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.id}
                type="button"
                className={activeSection === item.id ? 'active' : ''}
                onClick={() => setActiveSection(item.id)}
              >
                <Icon size={18} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="admin-sidebar-bottom">
          <button type="button" onClick={onBack}>
            <ArrowLeft size={18} />
            Back to Website
          </button>

          <button type="button" onClick={onLogout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">

        {/* DASHBOARD */}
        {activeSection === 'dashboard' && (
          <>
            <header className="admin-header">
              <div>
                <h1>Admin Dashboard</h1>
                <p>Welcome to LOXADA ANIME Management.</p>
              </div>

              <button
                type="button"
                onClick={refreshDashboard}
                disabled={refreshing}
              >
                <RefreshCw size={17} />
                {refreshing ? 'Refreshing...' : 'Refresh Data'}
              </button>
            </header>

            <section className="admin-welcome">
              <h2>Welcome, Administrator!</h2>
              <p>Manage your anime streaming platform from here.</p>
            </section>

            <div className="admin-stats-grid">
              <div className="admin-stat-card">
                <Film size={26} />
                <p>Total Anime</p>
                <h2>{loading ? '...' : totalAnime}</h2>
              </div>

              <div className="admin-stat-card">
                <ListVideo size={26} />
                <p>Total Episodes</p>
                <h2>{episodeLoading ? '...' : totalEpisodes}</h2>
              </div>

              <div className="admin-stat-card">
                <Users size={26} />
                <p>Registered Users</p>
                <h2>{usersLoading ? '...' : userError ? '—' : totalUsers}</h2>
                <button type="button" onClick={() => setActiveSection('users')}>
                  View Users
                </button>
              </div>

              <div className="admin-stat-card">
                <Crown size={26} />
                <p>Active Subscriptions</p>
                <h2>{usersLoading ? '...' : userError ? '—' : totalSubscriptions}</h2>
              </div>
            </div>

            <section className="admin-dashboard-cards">
              <div>
                <h3>Anime Management</h3>
                <p>Add, edit, and manage your anime library.</p>
                <button type="button" onClick={() => setActiveSection('anime')}>
                  Manage Anime
                </button>
              </div>

              <div>
                <h3>Episode Management</h3>
                <p>Add, edit, and manage your episodes.</p>
                <button type="button" onClick={() => setActiveSection('episodes')}>
                  Manage Episodes
                </button>
              </div>

              <div>
                <h3>User Management</h3>
                <p>View users and manage subscription plans.</p>
                <button type="button" onClick={() => setActiveSection('users')}>
                  Manage Users
                </button>
              </div>
            </section>
          </>
        )}

        {/* ANIME MANAGEMENT */}
        {activeSection === 'anime' && (
          <section>
            <header className="admin-header">
              <div>
                <h1>Manage Anime</h1>
                <p>Add, edit, and delete anime in your library.</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  resetAnimeForm()
                  setShowAnimeForm(true)
                }}
              >
                <Plus size={18} />
                Add Anime
              </button>
            </header>

            {showAnimeForm && (
              <form className="admin-anime-form" onSubmit={handleSaveAnime}>
                <h2>{editingAnime ? 'Edit Anime' : 'Add New Anime'}</h2>

                <label>Anime Title</label>
                <input
                  value={animeTitle}
                  onChange={(e) => setAnimeTitle(e.target.value)}
                  placeholder="Enter anime title"
                  required
                />

                <label>Synopsis</label>
                <textarea
                  value={animeSynopsis}
                  onChange={(e) => setAnimeSynopsis(e.target.value)}
                  placeholder="Enter anime synopsis"
                />

                <label>Poster Image URL</label>
                <input
                  type="url"
                  value={animePoster}
                  onChange={(e) => setAnimePoster(e.target.value)}
                  placeholder="https://example.com/poster.jpg"
                />

                <label>Banner Image URL</label>
                <input
                  type="url"
                  value={animeBanner}
                  onChange={(e) => setAnimeBanner(e.target.value)}
                  placeholder="https://example.com/banner.jpg"
                />

                <label>Release Year</label>
                <input
                  type="number"
                  min="1900"
                  max="2100"
                  value={animeYear}
                  onChange={(e) => setAnimeYear(e.target.value)}
                  placeholder="2026"
                />

                <label>Rating (0–10)</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={animeRating}
                  onChange={(e) => setAnimeRating(e.target.value)}
                  placeholder="8.5"
                />

                <div className="admin-spotlight-setting">
  <div className="admin-spotlight-info">
    <div className="admin-spotlight-icon">
      <Crown size={20} />
    </div>

    <div>
      <h3>Homepage Spotlight</h3>
      <p>
        Feature this anime on your website's homepage.
      </p>
    </div>
  </div>

  <button
    type="button"
    role="switch"
    aria-checked={animeFeatured}
    className={`admin-spotlight-toggle ${animeFeatured ? 'enabled' : ''}`}
    onClick={() => setAnimeFeatured((previous) => !previous)}
  >
    <span />
  </button>
</div>

<p className="admin-spotlight-status">
  {animeFeatured
    ? 'This anime will be featured on your homepage.'
    : 'This anime will not appear in the featured collection.'}
</p>

                {formError && (
                  <p className="admin-form-error">{formError}</p>
                )}

                <div className="admin-form-actions">
                  <button type="submit" disabled={saving}>
                    {saving
                      ? 'Saving...'
                      : editingAnime
                        ? 'Update Anime'
                        : 'Save Anime'}
                  </button>

                  <button type="button" onClick={resetAnimeForm}>
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="admin-episode-filter">
              <label>Search Anime</label>
              <div className="admin-search">
                <Search size={18} />
                <input
                  value={animeSearch}
                  onChange={(e) => setAnimeSearch(e.target.value)}
                  placeholder="Search anime titles..."
                />
                {animeSearch && (
                  <button type="button" onClick={() => setAnimeSearch('')}>
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <p>Loading anime...</p>
            ) : filteredAnime.length === 0 ? (
              <p>{animeSearch ? 'No matching anime found.' : 'No anime found.'}</p>
            ) : (
              <div className="admin-dashboard-cards">
                {filteredAnime.map((anime) => (
                  <div key={anime.id} className="admin-content-card">
                    {anime.poster_url && (
                      <img
                        src={anime.poster_url}
                        alt={anime.title}
                        className="admin-anime-poster"
                        loading="lazy"
                      />
                    )}

                    <h3>{anime.title}</h3>
                    <p>Year: {anime.release_year || 'Unknown'}</p>
                    <p>Rating: {anime.rating ?? 'Not rated'}</p>
                    <div className={`admin-featured-status ${anime.featured ? 'is-featured' : ''}`}>
  <Crown size={14} />
  {anime.featured ? 'HOMEPAGE SPOTLIGHT' : 'NOT FEATURED'}
</div>

                    <div className="admin-card-actions">
                      <button
                        type="button"
                        onClick={() => startEditAnime(anime)}
                      >
                        <Pencil size={16} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteAnime(anime.id)}
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* EPISODE MANAGEMENT */}
        {activeSection === 'episodes' && (
          <section>
            <header className="admin-header">
              <div>
                <h1>Manage Episodes</h1>
                <p>Add, edit, and delete episodes.</p>
              </div>

              <button
                type="button"
                onClick={fetchEpisodes}
                disabled={episodeLoading}
              >
                <RefreshCw size={17} />
                {episodeLoading ? 'Loading...' : 'Refresh Episodes'}
              </button>
            </header>

            <div className="admin-anime-form">
              <h2>{editingEpisode ? 'Edit Episode' : 'Add New Episode'}</h2>

              <label>Select Anime</label>
              <select
                value={selectedAnimeId}
                onChange={(e) => setSelectedAnimeId(e.target.value)}
              >
                <option value="">Choose an anime</option>
                {animeList.map((anime) => (
                  <option key={anime.id} value={anime.id}>
                    {anime.title}
                  </option>
                ))}
              </select>

              <label>Episode Number</label>
              <input
                type="number"
                min="1"
                step="1"
                value={episodeNumber}
                onChange={(e) => setEpisodeNumber(e.target.value)}
                placeholder="1"
              />

              <label>Episode Title</label>
              <input
                value={episodeTitle}
                onChange={(e) => setEpisodeTitle(e.target.value)}
                placeholder="Enter episode title"
              />

              <label>Video URL</label>
              <input
                type="url"
                value={episodeVideoUrl}
                onChange={(e) => setEpisodeVideoUrl(e.target.value)}
                placeholder="https://example.com/video.mp4"
              />

              {episodeError && (
                <p className="admin-form-error">{episodeError}</p>
              )}

              <div className="admin-form-actions">
                <button
                  type="button"
                  onClick={handleSaveEpisode}
                  disabled={episodeSaving}
                >
                  {episodeSaving
                    ? 'Saving...'
                    : editingEpisode
                      ? 'Update Episode'
                      : 'Save Episode'}
                </button>

                {editingEpisode && (
                  <button type="button" onClick={resetEpisodeForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </div>

            <div className="admin-episode-filter">
              <label>Filter Episodes by Anime</label>
              <select
                value={episodeFilterAnimeId}
                onChange={(e) => setEpisodeFilterAnimeId(e.target.value)}
              >
                <option value="">All anime</option>
                {animeList.map((anime) => (
                  <option key={anime.id} value={anime.id}>
                    {anime.title}
                  </option>
                ))}
              </select>

              <label>Search Episodes</label>
              <input
                value={episodeSearch}
                onChange={(e) => setEpisodeSearch(e.target.value)}
                placeholder="Search episode or anime title..."
              />
            </div>

            {episodeLoading ? (
              <p>Loading episodes...</p>
            ) : episodeError && !episodeList.length ? (
              <p className="admin-form-error">{episodeError}</p>
            ) : (
              <div className="admin-episode-list">
                {filteredEpisodes.map((episode) => (
                  <div key={episode.id} className="admin-episode-row">
                    <div>
                      <h3>Episode {episode.episode_number}</h3>
                      <p>{episode.title}</p>
                      <small>
                        {animeList.find(
                          (anime) => anime.id === episode.anime_id
                        )?.title || 'Unknown Anime'}
                      </small>
                    </div>

                    <div className="admin-card-actions">
                      <button
                        type="button"
                        onClick={() => startEditEpisode(episode)}
                      >
                        <Pencil size={16} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteEpisode(episode.id)}
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}

                {filteredEpisodes.length === 0 && (
                  <p>No episodes found for this selection.</p>
                )}
              </div>
            )}
          </section>
        )}

        {/* USERS AND SUBSCRIPTIONS */}
        {activeSection === 'users' && (
          <section>
            <header className="admin-header">
              <div>
                <h1>Users & Subscriptions</h1>
                <p>View registered accounts and manage their subscription plans.</p>
              </div>

              <button
                type="button"
                onClick={fetchUsers}
                disabled={usersLoading}
              >
                <RefreshCw size={17} />
                {usersLoading ? 'Loading...' : 'Refresh Users'}
              </button>
            </header>

            {userError && (
              <div className="admin-form-error admin-error-box">
                {userError}
              </div>
            )}

            <div className="admin-plan-summary">
              <div>
                <span>All Users</span>
                <strong>{usersLoading ? '...' : totalUsers}</strong>
              </div>
              <div>
                <span>Free</span>
                <strong>{usersLoading ? '...' : freeUsers}</strong>
              </div>
              <div>
                <span>Standard</span>
                <strong>{usersLoading ? '...' : standardUsers}</strong>
              </div>
              <div>
                <span>Premium</span>
                <strong>{usersLoading ? '...' : premiumUsers}</strong>
              </div>
            </div>

            <div className="admin-episode-filter">
              <label>Search Users by Email</label>
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Enter an email address..."
              />
            </div>

            {usersLoading ? (
              <p>Loading registered users...</p>
            ) : users.length === 0 && !userError ? (
              <p>No registered users found.</p>
            ) : (
              <div className="admin-users-table-wrap">
                <table className="admin-users-table">
                  <thead>
                    <tr>
                      <th>Email Address</th>
                      <th>Registration Date</th>
                      <th>Current Plan</th>
                      <th>Change Plan</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((user) => {
                      const currentPlan = getUserPlan(user)
                      const selectedPlan =
                        userPlanChanges[user.id] || currentPlan

                      return (
                        <tr key={user.id}>
                          <td>
                            <strong>{user.email || 'No email'}</strong>
                          </td>

                          <td>
                            {user.created_at
                              ? new Date(user.created_at).toLocaleDateString()
                              : 'Unknown'}
                          </td>

                          <td>
                            <span className={`admin-plan-badge ${currentPlan}`}>
                              {currentPlan.toUpperCase()}
                            </span>
                          </td>

                          <td>
                            <select
                              value={selectedPlan}
                              onChange={(e) =>
                                setUserPlanChanges((previous) => ({
                                  ...previous,
                                  [user.id]: e.target.value
                                }))
                              }
                            >
                              <option value="free">Free</option>
                              <option value="standard">Standard</option>
                              <option value="premium">Premium</option>
                            </select>
                          </td>

                          <td>
                            <button
                              type="button"
                              disabled={
                                updatingUserId === user.id ||
                                selectedPlan === currentPlan
                              }
                              onClick={() => handleUpdateUserPlan(user)}
                            >
                              {updatingUserId === user.id
                                ? 'Saving...'
                                : 'Update Plan'}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>

                {filteredUsers.length === 0 && (
                  <p>No users match your search.</p>
                )}
              </div>
            )}
          </section>
        )}


        {/* PAYMENT REQUESTS */}
        {activeSection === 'payments' && (
          <section>
            <header className="admin-header">
              <div>
                <h1>Payment Requests</h1>
                <p>Review customer payments and manage subscription approvals.</p>
              </div>

              <button
                type="button"
                onClick={fetchPaymentRequests}
                disabled={paymentsLoading}
              >
                <RefreshCw size={17} />
                {paymentsLoading ? 'Loading...' : 'Refresh Payments'}
              </button>
            </header>

            {paymentError && (
              <div className="admin-form-error admin-error-box">
                {paymentError}
              </div>
            )}

            <div className="admin-plan-summary">
              <div>
                <span>Total Requests</span>
                <strong>{paymentRequests.length}</strong>
              </div>
              <div>
                <span>Pending</span>
                <strong>
                  {paymentRequests.filter(p => p.status === 'pending').length}
                </strong>
              </div>
              <div>
                <span>Approved</span>
                <strong>
                  {paymentRequests.filter(p => p.status === 'approved').length}
                </strong>
              </div>
              <div>
                <span>Rejected</span>
                <strong>
                  {paymentRequests.filter(p => p.status === 'rejected').length}
                </strong>
              </div>
            </div>

            {paymentsLoading ? (
              <p>Loading payment requests...</p>
            ) : paymentRequests.length === 0 ? (
              <p>No payment requests have been submitted yet.</p>
            ) : (
              <div className="admin-users-table-wrap">
                <table className="admin-users-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Plan</th>
                      <th>Amount</th>
                      <th>Payment Method</th>
                      <th>Reference</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {paymentRequests.map(payment => {
                      const customer = users.find(
                        user => user.id === payment.user_id
                      )

                      const isReviewing =
                        reviewingPaymentId === payment.id

                      return (
                        <tr key={payment.id}>
                          <td>
                            <strong>
                              {customer?.email || payment.user_id}
                            </strong>
                          </td>

                          <td>
                            {payment.plan?.toUpperCase()}
                          </td>

                          <td>
                            ₱{Number(payment.amount).toFixed(2)}
                          </td>

                          <td>
                            {payment.payment_method === 'bank_transfer'
                              ? 'Bank Transfer'
                              : payment.payment_method?.toUpperCase()}
                          </td>

                          <td>{payment.reference_number}</td>

                          <td>
                            {payment.created_at
                              ? new Date(payment.created_at).toLocaleDateString()
                              : 'Unknown'}
                          </td>

                          <td>
                            <span className={`admin-plan-badge ${payment.status}`}>
                              {payment.status?.toUpperCase()}
                            </span>
                          </td>

                          <td>
                            <div className="admin-card-actions">
                              <button
                                type="button"
                                onClick={() => handleViewReceipt(payment)}
                              >
                                View Receipt
                              </button>

                              {payment.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isReviewing}
                                    onClick={() =>
                                      handleReviewPayment(payment, 'approved')
                                    }
                                  >
                                    {isReviewing ? 'Processing...' : 'Approve'}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isReviewing}
                                    onClick={() =>
                                      handleReviewPayment(payment, 'rejected')
                                    }
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}


        {/* ANALYTICS */}
        {activeSection === 'analytics' && (
          <section>
            <header className="admin-header">
              <div>
                <h1>Platform Analytics</h1>
                <p>Yearly registration and approved-payment overview.</p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <label htmlFor="analytics-year">Year</label>
                <select
                  id="analytics-year"
                  value={analyticsYear}
                  onChange={(e) => setAnalyticsYear(e.target.value)}
                >
                  <option value="2023">2023</option>
                  <option value="2024">2024</option>
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                </select>
              </div>
            </header>

            <div className="admin-welcome">
              <h2>{analyticsYear} Annual Report</h2>
              <p>
  {isDemoYear
    ? 'DEMO DATA: Industry-inspired simulated figures for demonstration only. These are not actual historical LOXADA records.'
    : 'LIVE DATA: Figures are calculated from records currently stored in your Supabase database.'}
</p>
            </div>

            <div className="admin-stats-grid">
              <div className="admin-stat-card">
                <Users size={26} />
                <p>New Registered Users</p>
                <h2>{isDemoYear
  ? displayedYearlyUsers.toLocaleString('en-PH')
  : usersLoading ? '...' : userError ? '—' : displayedYearlyUsers}</h2>
              </div>

              <div className="admin-stat-card">
                <CreditCard size={26} />
                <p>Approved Payments</p>
                <h2>{isDemoYear
  ? displayedYearlyPayments.toLocaleString('en-PH')
  : paymentsLoading ? '...' : displayedYearlyPayments}</h2>
              </div>

              <div className="admin-stat-card">
                <Crown size={26} />
                <p>Approved Payment Amount</p>
                <h2>
                  {paymentsLoading
                    ? '...'
                    : `₱${displayedYearlyRevenue.toLocaleString('en-PH', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}`}
                </h2>
              </div>

              <div className="admin-stat-card">
                <Film size={26} />
                <p>Anime in Current Catalog</p>
                <h2>{loading ? '...' : totalAnime}</h2>
              </div>
            </div>

            <div className="admin-welcome" style={{ marginTop: '24px' }}>
              <h2>Monthly User Registrations — {analyticsYear}</h2>
              <p>Number of accounts created in each month.</p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
                  gap: '14px',
                  alignItems: 'end',
                  marginTop: '24px'
                }}
              >
                {analyticsMonths.map((month) => (
                  <div
                    key={`users-${month.label}`}
                    style={{ textAlign: 'center', minWidth: 0 }}
                  >
                    <strong style={{ display: 'block', marginBottom: '6px' }}>
                      {month.users}
                    </strong>
                    <div
                      title={`${month.users} registrations`}
                      style={{
                        height: `${Math.max(5, (month.users / maxMonthlyUsers) * 150)}px`,
                        background: '#8b5cf6',
                        borderRadius: '6px 6px 0 0',
                        maxWidth: '42px',
                        margin: '0 auto'
                      }}
                    />
                    <small style={{ display: 'block', marginTop: '7px' }}>
                      {month.label}
                    </small>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-welcome" style={{ marginTop: '20px' }}>
              <h2>Monthly Approved Payment Amount — {analyticsYear}</h2>
              <p>
                Amounts are grouped by payment request submission date and include
                only requests whose current status is approved.
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
                  gap: '14px',
                  alignItems: 'end',
                  marginTop: '24px'
                }}
              >
                {analyticsMonths.map((month) => (
                  <div
                    key={`revenue-${month.label}`}
                    style={{ textAlign: 'center', minWidth: 0 }}
                  >
                    <strong
                      style={{
                        display: 'block',
                        marginBottom: '6px',
                        fontSize: '12px',
                        overflowWrap: 'anywhere'
                      }}
                    >
                      ₱{month.revenue.toLocaleString('en-PH')}
                    </strong>
                    <div
                      title={`₱${month.revenue.toLocaleString('en-PH')}`}
                      style={{
                        height: `${Math.max(5, (month.revenue / maxMonthlyRevenue) * 150)}px`,
                        background: '#22c55e',
                        borderRadius: '6px 6px 0 0',
                        maxWidth: '42px',
                        margin: '0 auto'
                      }}
                    />
                    <small style={{ display: 'block', marginTop: '7px' }}>
                      {month.label}
                    </small>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-welcome" style={{ marginTop: '20px' }}>
              <h2>Current Subscription Mix</h2>
              <p>
                This is the current user plan breakdown, not a historical
                year-by-year snapshot.
              </p>
              <div className="admin-plan-summary">
                <div>
                  <span>Free</span>
                  <strong>{usersLoading || userError ? '—' : freeUsers}</strong>
                </div>
                <div>
                  <span>Standard</span>
                  <strong>{usersLoading || userError ? '—' : standardUsers}</strong>
                </div>
                <div>
                  <span>Premium</span>
                  <strong>{usersLoading || userError ? '—' : premiumUsers}</strong>
                </div>
              </div>
            </div>

            <p className="admin-form-error" style={{ marginTop: '18px' }}>
              Data note: this version does not include watch counts or historical
              subscription snapshots because those records are not currently
              available in the Admin.jsx data sources. Revenue is based on the
              approved payment requests currently returned by Supabase.
            </p>

            <button
              type="button"
              onClick={refreshDashboard}
              disabled={refreshing}
              style={{ marginTop: '16px' }}
            >
              <RefreshCw size={17} />
              {refreshing ? 'Refreshing...' : 'Refresh Analytics'}
            </button>
          </section>
        )}

        {/* SETTINGS */}
        {activeSection === 'settings' && (
          <section>
            <header className="admin-header">
              <div>
                <h1>Settings</h1>
                <p>LOXADA ANIME administration information.</p>
              </div>
            </header>

            <div className="admin-welcome">
              <h2>Admin Account</h2>
              <p>Your dashboard is protected by your existing admin access.</p>
              <p>Manage administrator access through the Supabase admin_users table.</p>
            </div>

            <div className="admin-welcome">
              <h2>Platform Information</h2>
              <p>Website: LOXADA ANIME</p>
              <p>Database: Supabase</p>
              <p>Admin user management: Secure Edge Function</p>
            </div>

            <div className="admin-welcome">
              <h2>Dashboard Data</h2>
              <p>Anime records: {totalAnime}</p>
              <p>Episode records: {totalEpisodes}</p>
              <p>Registered users: {usersLoading ? 'Loading...' : userError ? 'Unavailable' : totalUsers}</p>

              <button
                type="button"
                onClick={refreshDashboard}
                disabled={refreshing}
              >
                <RefreshCw size={17} />
                {refreshing ? 'Refreshing...' : 'Refresh All Data'}
              </button>
            </div>
          </section>
        )}

      </main>
    </div>
  )
}

export default Admin
