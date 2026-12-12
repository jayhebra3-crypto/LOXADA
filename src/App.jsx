import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import { getEpisode } from './services/episodeApi'
import {
  Search, Play, Heart, Star, X, LogIn, Crown,
  ChevronRight, ChevronLeft, Lock, ArrowLeft,
  UserRound, Settings, Bell
} from 'lucide-react'
import './App.css'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import Admin from './Admin'

function App() {
  const navigate = useNavigate()
  const location = useLocation()

  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('All')
  const [favorites, setFavorites] = useState([])
  const [favoriteMessage, setFavoriteMessage] = useState('')
  const [animeList, setAnimeList] = useState([])
  const [genres, setGenres] = useState(['All'])
  const [animeGenres, setAnimeGenres] = useState([])
  const [genreRecords, setGenreRecords] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [episodes, setEpisodes] = useState([])
  const [apiEpisodes, setApiEpisodes] = useState([])
  const [apiLoading, setApiLoading] = useState(false)
  const [apiError, setApiError] = useState('')

  const [user, setUser] = useState(null)
  const [subscription, setSubscription] = useState(null)
  const [paymentHistory, setPaymentHistory] = useState([])
  const [notifications, setNotifications] = useState([])
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminChecked, setAdminChecked] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)

  // PROFILE MENU
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showProfilePanel, setShowProfilePanel] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)

  const [showAuth, setShowAuth] = useState(
    location.pathname === '/login'
  )
  const [isRegistering, setIsRegistering] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authMessage, setAuthMessage] = useState('')

  // PASSWORD RESET
  const [isResettingPassword, setIsResettingPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [resetMessage, setResetMessage] = useState('')
  const [resetError, setResetError] = useState('')
  const [sendingReset, setSendingReset] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const [showPayment, setShowPayment] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [paymentMessage, setPaymentMessage] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('gcash')
  const [paymentReference, setPaymentReference] = useState('')
  const [paymentReceipt, setPaymentReceipt] = useState(null)
  const [submittingPayment, setSubmittingPayment] = useState(false)
  const [cardholder, setCardholder] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')

  // ROUTE INFORMATION
  const currentPage = location.pathname
  const pathParts = currentPage.split('/').filter(Boolean)

  const isAnimeDetailPage =
    pathParts[0] === 'anime' && pathParts.length === 2

  const isWatchPage =
    pathParts[0] === 'watch' && pathParts.length === 3

  const routeAnimeId = isAnimeDetailPage
    ? pathParts[1]
    : isWatchPage
      ? pathParts[1]
      : null

  const routeEpisodeNumber = isWatchPage
    ? Math.max(1, Number(pathParts[2]) || 1)
    : 1

  const activeAnime = routeAnimeId
    ? animeList.find(
        (anime) => String(anime.id) === String(routeAnimeId)
      )
    : null

  function goToPage(path) {
    setShowAuth(false)
    setShowPayment(false)
    setShowProfileMenu(false)
    setShowProfilePanel(false)
    navigate(path)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openAnimeDetails(anime) {
    goToPage(`/anime/${anime.id}`)
  }

  function openWatchPage(anime, episodeNumber = 1) {
    goToPage(`/watch/${anime.id}/${episodeNumber}`)
  }

  // PROFILE ACTIONS
  function openProfilePanel() {
    setShowProfileMenu(false)
    setProfileMessage('')
    setShowProfilePanel(true)
  }

  async function sendProfilePasswordReset() {
    if (!user?.email) {
      setProfileMessage('No account email was found.')
      return
    }

    setProfileLoading(true)
    setProfileMessage('')

    const { error } = await supabase.auth.resetPasswordForEmail(
      user.email,
      {
        redirectTo: `${window.location.origin}/reset-password`
      }
    )

    setProfileLoading(false)

    if (error) {
      setProfileMessage(error.message)
      return
    }

    setProfileMessage(
      'Password reset email sent! Check your inbox and spam folder.'
    )
  }

  // ADMIN PERMISSION
  async function checkAdmin(userId) {
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()

    if (error) {
      setIsAdmin(false)
    } else {
      setIsAdmin(!!data)
    }

    setAdminChecked(true)
  }

  // LOAD ANIME AND GENRES
  useEffect(() => {
    async function fetchAnime() {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('anime')
        .select('*')
        .order('title', { ascending: true })

      if (error) {
        setError(error.message)
        setAnimeList([])
        setLoading(false)
        return
      }

      setAnimeList(data ?? [])
      setLoading(false)

      const { data: genreData, error: genreError } = await supabase
        .from('genres')
        .select('*')
        .order('name')

      if (genreError) {
        console.error('Genre error:', genreError)
        return
      }

      setGenres([
        'All',
        ...(genreData ?? []).map((item) => item.name)
      ])
      setGenreRecords(genreData ?? [])

      const { data: linkData, error: linkError } = await supabase
        .from('anime_genres')
        .select('*')

      if (linkError) {
        console.error('Anime genre error:', linkError)
        return
      }

      setAnimeGenres(linkData ?? [])
    }

    fetchAnime()
  }, [])

  // LOAD EPISODES FOR THE ANIME ON THE DETAILS OR WATCH PAGE
  useEffect(() => {
    let mounted = true

    async function loadEpisodes() {
      if (!activeAnime) {
        setEpisodes([])
        setApiEpisodes([])
        setApiError('')
        setApiLoading(false)
        return
      }

      setEpisodes([])
      setApiEpisodes([])
      setApiError('')

      const { data, error } = await supabase
        .from('episodes')
        .select('*')
        .eq('anime_id', activeAnime.id)
        .order('episode_number', { ascending: true })

      if (!mounted) return

      if (error) {
        console.error('Episode error:', error)
        setEpisodes([])
      } else {
        setEpisodes(data || [])
      }

      if (!activeAnime.api_id) {
        setApiLoading(false)
        return
      }

      setApiLoading(true)

      try {
        const result = await getEpisode(activeAnime.api_id)

        if (!mounted) return

        setApiEpisodes(result.data?.episodes || [])
      } catch (error) {
        if (!mounted) return

        console.error('Episode API error:', error)
        setApiError(error.message)
        setApiEpisodes([])
      } finally {
        if (mounted) setApiLoading(false)
      }
    }

    loadEpisodes()

    return () => {
      mounted = false
    }
  }, [activeAnime?.id, activeAnime?.api_id])

  
// SUBSCRIPTION
async function fetchSubscription(userId) {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    console.error('Subscription error:', error)
    setSubscription(null)
    return
  }

  if (!data) {
    const { data: newSubscription, error: insertError } =
      await supabase
        .from('subscriptions')
        .insert({
          user_id: userId,
          plan: 'free',
          status: 'active'
        })
        .select()
        .single()

    if (insertError) {
      console.error('Free subscription error:', insertError)
      setSubscription(null)
      return
    }

    setSubscription(newSubscription)
    return
  }

  // Check whether the subscription has expired
  if (
    data.status === 'active' &&
    data.expires_at &&
    new Date(data.expires_at) <= new Date()
  ) {
    const { data: expiredSubscription, error: updateError } =
      await supabase
        .from('subscriptions')
        .update({ status: 'expired' })
        .eq('id', data.id)
        .select()
        .single()

    if (updateError) {
      console.error('Subscription expiration error:', updateError)
      setSubscription(data)
      return
    }

    setSubscription(expiredSubscription)
    return
  }

  setSubscription(data)
}

  async function fetchFavorites(userId) {
    const { data, error } = await supabase
      .from('favorites')
      .select('anime_id')
      .eq('user_id', userId)

    if (error) {
      console.error('Favorites loading error:', error)
      setFavorites([])
      return
    }

    setFavorites((data ?? []).map((item) => String(item.anime_id)))
  }


async function fetchPaymentHistory(userId) {
  const { data, error } = await supabase
    .from('payment_requests')
    .select('id, created_at, plan, amount, payment_method, reference_number, status')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Payment history error:', error)
    return
  }

  setPaymentHistory(data ?? [])
}

async function fetchNotifications(userId) {
  async function markNotificationAsRead(notificationId) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)

  if (error) {
    console.error('Notification update error:', error)
    return
  }

  setNotifications((previous) =>
    previous.map((notification) =>
      notification.id === notificationId
        ? { ...notification, is_read: true }
        : notification
    )
  )
}
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Notification loading error:', error)
    setNotifications([])
    return
  }

  setNotifications(data ?? [])
}

async function markNotificationAsRead(notificationId) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)

  if (error) {
    console.error('Notification update error:', error)
    alert('Could not mark notification as read.')
    return
  }

  setNotifications((previous) =>
    previous.map((notification) =>
      notification.id === notificationId
        ? { ...notification, is_read: true }
        : notification
    )
  )
}


  // AUTHENTICATION
  useEffect(() => {
    let mounted = true

    async function getUser() {
      const { data } = await supabase.auth.getSession()
      const currentUser = data.session?.user ?? null

      if (!mounted) return

      setUser(currentUser)
      setAuthLoading(false)

      if (currentUser) {
        checkAdmin(currentUser.id)
        fetchSubscription(currentUser.id)
        fetchFavorites(currentUser.id)
        fetchPaymentHistory(currentUser.id)
        fetchNotifications(currentUser.id)
      } else {
        setIsAdmin(false)
        setAdminChecked(true)
        setSubscription(null)
        setFavorites([])
        setPaymentHistory([])
        setNotifications([])
      }
    }

    getUser()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        const currentUser = session?.user ?? null

        if (event === 'PASSWORD_RECOVERY') {
          setIsResettingPassword(true)
          setShowAuth(false)
          setResetMessage('')
          setResetError('')
        }

        setUser(currentUser)
        setAuthLoading(false)

        if (currentUser) {
          setAdminChecked(false)

          setTimeout(() => {
            checkAdmin(currentUser.id)
            fetchSubscription(currentUser.id)
            fetchFavorites(currentUser.id)
          }, 0)
        } else {
          setIsAdmin(false)
          setAdminChecked(true)
          setSubscription(null)
          setFavorites([])
          setShowProfileMenu(false)
          setShowProfilePanel(false)
        }
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // SHOW LOGIN OR PASSWORD RESET PAGE
  useEffect(() => {
    if (location.pathname === '/reset-password') {
      setIsResettingPassword(true)
      setShowAuth(false)
    }

    if (location.pathname === '/login' && !user) {
      setShowAuth(true)
    }
  }, [location.pathname, user])

  // FILTER ANIME
  const filteredAnime = animeList.filter((anime) => {
    const matchesSearch = anime.title
      ?.toLowerCase()
      .includes(search.toLowerCase())

    const selectedGenre = genreRecords.find(
      (item) => item.name === genre
    )

    const matchesGenre =
      genre === 'All' ||
      animeGenres.some(
        (item) =>
          item.anime_id === anime.id &&
          item.genre_id === selectedGenre?.id
      )

    return matchesSearch && matchesGenre
  })

  // FEATURED AND TRENDING ANIME
  const featuredAnime = animeList.find(
    (anime) => anime.title?.toLowerCase().includes('one piece')
  )

  const trendingAnime = animeList
    .filter((anime) => anime.featured)
    .slice(0, 5)

  // FAVORITES
  async function toggleFavorite(id) {
    if (!user) {
      openLogin()
      return
    }

    const animeId = String(id)
    const isFavorite = favorites.includes(animeId)

    if (isFavorite) {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('anime_id', animeId)

      if (error) {
        console.error('Remove favorite error:', error)
        alert('Could not remove favorite. Please try again.')
        return
      }

      setFavorites((previous) =>
        previous.filter((item) => item !== animeId)
      )

      setFavoriteMessage('Removed from Favorites')
    } else {
      const { error } = await supabase
        .from('favorites')
        .insert({
          user_id: user.id,
          anime_id: animeId
        })

      if (error) {
        console.error('Add favorite error:', error)
        alert('Could not save favorite. Please try again.')
        return
      }

      setFavorites((previous) => [...previous, animeId])
      setFavoriteMessage('Added to Favorites')
    }
  }

  const favoriteAnime = animeList.filter((anime) =>
    favorites.includes(String(anime.id))
  )

  // EPISODE DATA
  const displayedEpisodes =
    apiEpisodes.length > 0 ? apiEpisodes : episodes

  const currentEpisodeIndex = Math.max(
    0,
    displayedEpisodes.findIndex(
      (episode) =>
        Number(episode.episode ?? episode.episode_number) ===
        routeEpisodeNumber
    )
  )

  const activeEpisode = displayedEpisodes[currentEpisodeIndex]

  const activeEpisodeNumber = activeEpisode
    ? Number(activeEpisode.episode ?? activeEpisode.episode_number)
    : routeEpisodeNumber

  
// SUBSCRIPTION ACCESS
const subscriptionIsActive =
  subscription?.status === 'active' &&
  (
    !subscription?.expires_at ||
    new Date(subscription.expires_at) > new Date()
  )

  const showExpirationReminder =
  subscriptionIsActive &&
  subscription?.plan !== 'free' &&
  subscription?.expires_at &&
  (
    new Date(subscription.expires_at).getTime() -
    Date.now()
  ) <= 3 * 24 * 60 * 60 * 1000

const currentPlan = subscriptionIsActive
  ? subscription?.plan || 'free'
  : 'free'

const maxEpisodes =
  currentPlan === 'premium'
    ? Infinity
    : currentPlan === 'standard'
      ? 5
      : 1

const activeEpisodeLocked = activeEpisodeNumber > maxEpisodes

const upgradePlan =
  currentPlan === 'free' ? 'standard' : 'premium'


  function goToPreviousEpisode() {
    if (currentEpisodeIndex > 0 && activeAnime) {
      const previousEpisode = displayedEpisodes[currentEpisodeIndex - 1]
      const number = Number(
        previousEpisode.episode ?? previousEpisode.episode_number
      )

      openWatchPage(activeAnime, number)
    }
  }

  function goToNextEpisode() {
    if (
      currentEpisodeIndex < displayedEpisodes.length - 1 &&
      activeAnime
    ) {
      const nextEpisode = displayedEpisodes[currentEpisodeIndex + 1]
      const number = Number(
        nextEpisode.episode ?? nextEpisode.episode_number
      )

      openWatchPage(activeAnime, number)
    }
  }

  function selectEpisode(episodeNumber) {
    if (!activeAnime) return

    if (episodeNumber > maxEpisodes) {
      goToPage('/subscription')
      return
    }

    openWatchPage(activeAnime, episodeNumber)
  }

  function getAnimeGenres(animeId) {
    return animeGenres
      .filter((item) => item.anime_id === animeId)
      .map((item) => {
        return genreRecords.find(
          (genreItem) => genreItem.id === item.genre_id
        )?.name
      })
      .filter(Boolean)
  }

  // SEND PASSWORD RESET EMAIL
  async function sendPasswordReset() {
    setAuthError('')
    setAuthMessage('')

    if (!email.trim()) {
      setAuthError('Please enter your account email first.')
      return
    }

    setSendingReset(true)

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/reset-password`
      }
    )

    setSendingReset(false)

    if (error) {
      setAuthError(error.message)
      return
    }

    setAuthMessage(
      'Password reset email sent! Check your inbox and spam folder.'
    )
  }

  // SAVE NEW PASSWORD
  async function saveNewPassword() {
    setResetError('')
    setResetMessage('')

    if (newPassword.length < 6) {
      setResetError('Your password must have at least 6 characters.')
      return
    }

    if (newPassword !== confirmNewPassword) {
      setResetError('Your passwords do not match.')
      return
    }

    setSavingPassword(true)

    const { error } = await supabase.auth.updateUser({
      password: newPassword
    })

    setSavingPassword(false)

    if (error) {
      setResetError(error.message)
      return
    }

    setNewPassword('')
    setConfirmNewPassword('')
    setIsResettingPassword(false)
    setResetMessage('')
    setShowAuth(true)
    setAuthError('')
    setAuthMessage('Your password has been changed successfully!')
    setPassword('')
  }

  // AUTHENTICATION ACTIONS
  async function handleAuth() {
    setAuthError('')
    setAuthMessage('')

    if (!email || !password) {
      setAuthError('Please enter your email and password.')
      return
    }

    if (isRegistering) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password
      })

      if (error) {
        setAuthError(error.message)
        return
      }

      if (!data.session) {
        setAuthMessage(
          'Account created! Please check your email to confirm your account.'
        )
      } else {
        setShowAuth(false)
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        setAuthError(error.message)
        return
      }

      const { data: adminData, error: adminError } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle()

      if (adminError) {
        setAuthError('Could not verify administrator access. Please try again.')
        console.error('Admin login check error:', adminError)
        return
      }

      setUser(data.user)
      setIsAdmin(!!adminData)
      setAdminChecked(true)
      setShowAuth(false)

      if (adminData) {
        goToPage('/admin')
      }
    }
  }

  async function handleLogout() {
    setShowProfileMenu(false)
    setShowProfilePanel(false)

    const { error } = await supabase.auth.signOut()

    if (error) {
      setAuthError(error.message)
    } else {
      setFavorites([])
      goToPage('/')
    }
  }

  function openLogin() {
    setIsRegistering(false)
    setAuthError('')
    setAuthMessage('')
    setShowProfileMenu(false)
    setShowAuth(true)
  }

  // SUBSCRIPTION PLANS
  function choosePlan(plan) {
    if (!user) {
      openLogin()
      return
    }

    if (plan === 'free') {
      setPaymentMessage('You are already on the Free plan.')
      return
    }

    if (subscription?.plan === plan) {
      setPaymentMessage(`You are already on the ${plan} plan.`)
      return
    }

    setSelectedPlan(plan)
    setPaymentMessage('')
    setShowPayment(true)
  }

  // DEMO PAYMENT
  async function handleDemoPayment() {
    if (!user || !selectedPlan) return

    setPaymentMessage('')

    if (!paymentReference.trim()) {
      setPaymentMessage('Please enter your payment reference number.')
      return
    }

    if (!paymentReceipt) {
      setPaymentMessage('Please upload your payment receipt.')
      return
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf'
    ]

    if (!allowedTypes.includes(paymentReceipt.type)) {
      setPaymentMessage('Upload a JPG, PNG, WEBP, or PDF receipt.')
      return
    }

    if (paymentReceipt.size > 5 * 1024 * 1024) {
      setPaymentMessage('Your receipt must be 5 MB or smaller.')
      return
    }

    setSubmittingPayment(true)
    setPaymentMessage('Uploading your receipt...')

    const safeFileName = paymentReceipt.name.replace(
      /[^a-zA-Z0-9._-]/g,
      '_'
    )

    const receiptPath =
      `${user.id}/${Date.now()}-${safeFileName}`

    const { error: uploadError } = await supabase.storage
      .from('payment-receipts')
      .upload(receiptPath, paymentReceipt, {
        contentType: paymentReceipt.type,
        upsert: false
      })

    if (uploadError) {
      setSubmittingPayment(false)
      setPaymentMessage(uploadError.message)
      return
    }

    const amount = selectedPlan === 'standard' ? 99 : 199

    const { error: insertError } = await supabase
      .from('payment_requests')
      .insert({
        user_id: user.id,
        plan: selectedPlan,
        amount,
        payment_method: paymentMethod,
        reference_number: paymentReference.trim(),
        receipt_url: receiptPath,
        status: 'pending'
      })

    setSubmittingPayment(false)

    if (insertError) {
      setPaymentMessage(
        'Receipt uploaded, but payment submission failed: ' +
        insertError.message
      )
      return
    }
    
    await fetchPaymentHistory(user.id)

    setPaymentMessage(
      'Payment submitted successfully! Please wait for admin approval.'
    )

    setPaymentReference('')
    setPaymentReceipt(null)
    setSelectedPlan(null)
    setShowPayment(false)
  }

  // LOADING
  if (authLoading) {
    return <div className="page-loading">LOXADA ANIME</div>
  }

  // PASSWORD RESET SCREEN
  if (isResettingPassword) {
    return (
      <div className="auth-overlay">
        <div className="auth-box">
          <p className="eyebrow">LOXADA ANIME ACCOUNT</p>
          <h2>Create New Password</h2>
          <p>Enter your new password below.</p>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              saveNewPassword()
            }}
          >
            <input
              type="password"
              placeholder="New password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={6}
              required
            />

            <input
              type="password"
              placeholder="Confirm new password"
              value={confirmNewPassword}
              onChange={(event) => setConfirmNewPassword(event.target.value)}
              minLength={6}
              required
            />

            {resetError && (
              <p className="auth-error">{resetError}</p>
            )}

            {resetMessage && (
              <p className="auth-message">{resetMessage}</p>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={savingPassword}
            >
              {savingPassword ? 'Saving...' : 'Save New Password'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // LOGGED-IN USERS CANNOT OPEN LOGIN PAGE
  if (user && location.pathname === '/login') {
    if (!adminChecked) {
      return <div className="page-loading">Checking account...</div>
    }

    return <Navigate to={isAdmin ? '/admin' : '/'} replace />
  }

  if (location.pathname === '/admin') {
    if (authLoading || !adminChecked) {
      return <div className="page-loading">Checking administrator access...</div>
    }

    if (!user || !isAdmin) {
      return (
        <div className="admin-access-denied">
          <h2>Access Denied</h2>
          <p>Administrator access is required.</p>
          <button onClick={() => navigate('/')}>Back to Website</button>
        </div>
      )
    }

    return <Admin onBack={() => navigate('/')} onLogout={handleLogout} />
  }

  // REUSABLE ANIME CARD
  function AnimeCard({ anime }) {
    return (
      <article
        className="anime-card"
        onClick={() => openAnimeDetails(anime)}
      >
        <div className="anime-poster">
          {anime.poster_url ? (
            <img
              src={anime.poster_url}
              alt={anime.title}
              className="anime-poster-image"
              loading="lazy"
            />
          ) : (
            <div className="poster-placeholder">
              {anime.title}
            </div>
          )}

          <button
            type="button"
            className={`favorite-button ${
              favorites.includes(String(anime.id)) ? 'is-favorite' : ''
            }`}
            aria-label="Toggle favorite"
            title={user ? 'Add to Favorites' : 'Log in to save favorites'}
            onClick={(event) => {
              event.stopPropagation()
              toggleFavorite(anime.id)
            }}
          >
            <Heart
              size={18}
              fill={
                favorites.includes(String(anime.id))
                  ? 'currentColor'
                  : 'none'
              }
            />
          </button>

          <div className="poster-overlay">
            <span>VIEW ANIME</span>
          </div>
        </div>

        <div className="anime-info">
          <h3>{anime.title}</h3>
          <div className="anime-meta">
            <span>{anime.release_year || 'Year unknown'}</span>
            <span className="rating">
              <Star size={13} fill="currentColor" />
              {anime.rating || 'N/A'}
            </span>
          </div>
        </div>
      </article>
    )
  }

  return (
    <div className="website" id="top">
      {favoriteMessage && (
        <div className="favorite-toast">
          <Heart size={16} />
          {favoriteMessage}
          <button
            type="button"
            onClick={() => setFavoriteMessage('')}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* NAVIGATION */}
      <nav className="navbar">
        <button
          type="button"
          className="logo"
          onClick={() => goToPage('/')}
        >
          LOXADA<span>ANIME</span>
        </button>

        <div className="nav-links">
          <button
            type="button"
            className={currentPage === '/' ? 'nav-link-active' : ''}
            onClick={() => goToPage('/')}
          >
            Home
          </button>

          <button
            type="button"
            className={currentPage === '/anime' ? 'nav-link-active' : ''}
            onClick={() => goToPage('/anime')}
          >
            Anime
          </button>

          <button
            type="button"
            className={`nav-section-button ${
              currentPage === '/favorites' ? 'nav-link-active' : ''
            }`}
            onClick={() => goToPage('/favorites')}
          >
            <Heart size={16} />
            Favorites
          </button>

          <button
            type="button"
            className={`nav-section-button ${
              currentPage === '/subscription' ? 'nav-link-active' : ''
            }`}
            onClick={() => goToPage('/subscription')}
          >
            <Crown size={16} />
            Subscription
          </button>
                </div>

        <div className="nav-account">
          {user ? (
            <>
    <div className="notification-wrapper">
  <button
    type="button"
    className="notification-bell"
    aria-label="Notifications"
    onClick={() =>
      setShowNotificationPanel((previous) => !previous)
    }
  >
    <Bell size={22} />

    {notifications.filter((item) => !item.is_read).length > 0 && (
      <span className="notification-count">
        {notifications.filter((item) => !item.is_read).length}
      </span>
    )}
  </button>

  {showNotificationPanel && (
    <div className="notification-panel">
      <div className="notification-panel-header">
        <h3>Notifications</h3>
        <button
          type="button"
          onClick={() => setShowNotificationPanel(false)}
        >
          ×
        </button>
      </div>

      {notifications.length === 0 ? (
        <p>No notifications yet.</p>
      ) : (
        <div className="notification-list">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`notification-item ${
                notification.is_read ? 'read' : 'unread'
              }`}
            >
              <strong>{notification.title}</strong>
              <p>{notification.message}</p>
              <small>
                {new Date(notification.created_at).toLocaleString()}
              </small>

              {!notification.is_read && (
                <button
                  type="button"
                  onClick={() =>
                    markNotificationAsRead(notification.id)
                  }
                >
                  Mark as read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )}
</div>

    <div style={{ position: 'relative' }}>
              <button
                type="button"
                aria-label="Open profile menu"
                aria-expanded={showProfileMenu}
                title="My Profile"
                onClick={() => setShowProfileMenu((previous) => !previous)}
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#202630',
                  border: '1px solid #586273',
                  color: '#ffffff',
                  cursor: 'pointer'
                }}
              >
                <UserRound size={22} />
              </button>

              {showProfileMenu && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 12px)',
                    right: 0,
                    width: '235px',
                    padding: '10px',
                    borderRadius: '12px',
                    border: '1px solid #343b48',
                    background: '#171b23',
                    boxShadow: '0 12px 35px rgba(0,0,0,0.45)',
                    zIndex: 1000
                  }}
                >
                  <div
                    style={{
                      padding: '10px 10px 13px',
                      borderBottom: '1px solid #343b48',
                      marginBottom: '7px'
                    }}
                  >
                    <strong
                      style={{
                        display: 'block',
                        color: '#ffffff',
                        fontSize: '13px',
                        marginBottom: '5px'
                      }}
                    >
                      My Account
                    </strong>
                    <span
                      style={{
                        display: 'block',
                        color: '#a6afbd',
                        fontSize: '11px',
                        overflowWrap: 'anywhere'
                      }}
                    >
                      {user.email}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={openProfilePanel}
                    style={profileMenuButtonStyle}
                  >
                    <UserRound size={16} />
                    My Profile
                  </button>

                  <button
                    type="button"
                    onClick={() => goToPage('/favorites')}
                    style={profileMenuButtonStyle}
                  >
                    <Heart size={16} />
                    My Favorites
                  </button>

                  <button
                    type="button"
                    onClick={() => goToPage('/subscription')}
                    style={profileMenuButtonStyle}
                  >
                    <Crown size={16} />
                    My Subscription
                  </button>

                  <button
                    type="button"
                    onClick={openProfilePanel}
                    style={profileMenuButtonStyle}
                  >
                    <Settings size={16} />
                    Settings
                  </button>

                  <div
                    style={{
                      borderTop: '1px solid #343b48',
                      marginTop: '7px',
                      paddingTop: '7px'
                    }}
                  >
                    <button
                      type="button"
                      onClick={handleLogout}
                      style={{
                        ...profileMenuButtonStyle,
                        color: '#ff8585'
                      }}
                    >
                      <LogIn size={16} />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
            </>
          ) : (
            <button className="nav-button" onClick={openLogin}>
              <LogIn size={16} />
              Login
            </button>
          )}
        </div>
      </nav>

      {/* PROFILE WINDOW */}
      {showProfilePanel && user && (
        <div
          className="auth-overlay"
          onClick={() => setShowProfilePanel(false)}
          style={{ zIndex: 1200 }}
        >
          <div
            className="auth-box"
            onClick={(event) => event.stopPropagation()}
            style={{ position: 'relative' }}
          >
            <button
              type="button"
              className="auth-close"
              onClick={() => setShowProfilePanel(false)}
              aria-label="Close profile"
            >
              <X size={20} />
            </button>

            <p className="eyebrow">LOXADA ANIME ACCOUNT</p>

            <div
              style={{
                width: '76px',
                height: '76px',
                margin: '15px auto',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#252d3a',
                border: '2px solid #66758b',
                color: '#ffffff'
              }}
            >
              <UserRound size={38} />
            </div>

            <h2>My Profile</h2>

            <p
              style={{
                overflowWrap: 'anywhere',
                fontSize: '13px'
              }}
            >
              {user.email}
            </p>

            <div
              style={{
                background: '#202630',
                border: '1px solid #343d4b',
                borderRadius: '10px',
                padding: '14px',
                margin: '20px 0',
                textAlign: 'left'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginBottom: '12px'
                }}
              >
                <span style={{ color: '#aeb7c5' }}>Subscription</span>
                <strong style={{ color: '#ffffff' }}>
                  {currentPlan.toUpperCase()}
                </strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}
              >
                <span style={{ color: '#aeb7c5' }}>Saved Anime</span>
                <strong style={{ color: '#ffffff' }}>
                  {favoriteAnime.length}
                </strong>
              </div>
            </div>

            <button
              type="button"
              className="secondary-button"
              style={{
                width: '100%',
                justifyContent: 'center',
                marginBottom: '10px'
              }}
              onClick={() => goToPage('/favorites')}
            >
              <Heart size={16} />
              View My Favorites
            </button>

            <button
              type="button"
              className="secondary-button"
              style={{
                width: '100%',
                justifyContent: 'center',
                marginBottom: '15px'
              }}
              onClick={() => goToPage('/subscription')}
            >
              <Crown size={16} />
              Manage Subscription
            </button>

            <div
              style={{
                borderTop: '1px solid #343b48',
                paddingTop: '15px'
              }}
            >
              <p
                style={{
                  textAlign: 'left',
                  fontSize: '13px',
                  fontWeight: 700,
                  marginBottom: '10px'
                }}
              >
                ACCOUNT SETTINGS
              </p>

              <button
                type="button"
                className="auth-submit"
                onClick={sendProfilePasswordReset}
                disabled={profileLoading}
              >
                {profileLoading
                  ? 'Sending Email...'
                  : 'Change Password'}
              </button>

              {profileMessage && (
                <p
                  className={
                    profileMessage.includes('sent!')
                      ? 'auth-message'
                      : 'auth-error'
                  }
                  style={{ marginTop: '12px' }}
                >
                  {profileMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HOME PAGE */}
      {currentPage === '/' && (
        <>
          <section
            className="hero"
            style={{
              backgroundImage: `
                linear-gradient(90deg, #08090c 0%, rgba(8,9,12,.94) 30%, rgba(8,9,12,.55) 65%, rgba(8,9,12,.2) 100%),
                linear-gradient(0deg, #08090c 0%, transparent 45%),
                url("${featuredAnime?.banner_url || featuredAnime?.poster_url || 'https://cdn.myanimelist.net/images/anime/6/73245.jpg'}")
              `
            }}
          >
            <div className="hero-content">
              <div className="featured-label">
                <span className="featured-dot"></span>
                LOXADA FEATURED COLLECTION
              </div>

              <p className="hero-kicker">
                THE GRAND ADVENTURE BEGINS
              </p>

              <h1>ONE PIECE</h1>

              <div className="hero-meta">
                <span>ADVENTURE</span>
                <span>•</span>
                <span>ACTION</span>
                <span>•</span>
                <span>ANIME</span>

                {featuredAnime?.release_year && (
                  <>
                    <span>•</span>
                    <span>{featuredAnime.release_year}</span>
                  </>
                )}
              </div>

              <p className="hero-description">
                {featuredAnime?.synopsis ||
                  'Join Monkey D. Luffy and the Straw Hat Pirates on their journey to find the legendary treasure and become the King of the Pirates.'}
              </p>

              <div className="hero-buttons">
                <button
                  className="primary-button"
                  onClick={() => {
                    if (featuredAnime) {
                      openAnimeDetails(featuredAnime)
                    } else {
                      goToPage('/anime')
                    }
                  }}
                >
                  <Play size={17} fill="currentColor" />
                  View Anime
                </button>

                <button
                  className="secondary-button"
                  onClick={() => goToPage('/anime')}
                >
                  Explore Collection
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>

            <div className="hero-caption">
              <span>THE LOXADA ANIME COLLECTION</span>
              <span>01 / FEATURED</span>
            </div>
          </section>

          {trendingAnime.length > 0 && (
            <section className="content-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">WHAT PEOPLE ARE WATCHING</p>
                  <h2>Trending Now</h2>
                </div>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => goToPage('/anime')}
                >
                  View all <ChevronRight size={16} />
                </button>
              </div>

              <div className="anime-grid">
                {trendingAnime.map((anime) => (
                  <AnimeCard anime={anime} key={anime.id} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* ANIME CATALOG */}
      {currentPage === '/anime' && (
        <main className="catalog page-view">
          <div className="page-view-heading">
            <p className="eyebrow">THE LOXADA COLLECTION</p>
            <h1>Explore Anime</h1>
            <p>Discover your next favorite series.</p>
          </div>

          <div className="section-heading catalog-heading">
            <div>
              <p className="eyebrow">FIND YOUR NEXT FAVORITE</p>
              <h2>Anime Catalog</h2>
            </div>

            <div className="search-box">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search anime..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button
                  className="clear-search"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="genre-list">
            {genres.map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => setGenre(item)}
                className={genre === item ? 'genre active' : 'genre'}
              >
                {item}
              </button>
            ))}
          </div>

          {loading && (
            <p className="status-message">Loading anime...</p>
          )}

          {error && (
            <p className="error-message">
              Could not load anime: {error}
            </p>
          )}

          {!loading && !error && (
            <div className="anime-grid">
              {filteredAnime.map((anime) => (
                <AnimeCard anime={anime} key={anime.id} />
              ))}
            </div>
          )}

          {!loading && filteredAnime.length === 0 && !error && (
            <p className="empty-message">
              No anime found. Try another search or genre.
            </p>
          )}
        </main>
      )}

      {/* ANIME DETAILS PAGE */}
      {isAnimeDetailPage && (
        <main className="detail-page page-view">
          {loading ? (
            <p className="status-message">Loading anime details...</p>
          ) : !activeAnime ? (
            <div className="page-empty-state">
              <h2>Anime not found</h2>
              <button
                className="nav-button"
                onClick={() => goToPage('/anime')}
              >
                Back to Anime
              </button>
            </div>
          ) : (
            <>
              <button
                className="back-link"
                onClick={() => goToPage('/anime')}
              >
                <ArrowLeft size={17} />
                Back to Anime
              </button>

              <div className="detail-hero">
                <div className="detail-poster-wrap">
                  {activeAnime.poster_url ? (
                    <img
                      src={activeAnime.poster_url}
                      alt={activeAnime.title}
                      className="detail-poster"
                    />
                  ) : (
                    <div className="detail-poster-placeholder">
                      {activeAnime.title}
                    </div>
                  )}
                </div>

                <div className="detail-information">
                  <p className="eyebrow">ANIME DETAILS</p>
                  <h1>{activeAnime.title}</h1>

                  <div className="detail-meta">
                    <span>
                      {activeAnime.release_year || 'Year unknown'}
                    </span>
                    <span className="rating">
                      <Star size={15} fill="currentColor" />
                      {activeAnime.rating || 'N/A'}
                    </span>
                  </div>

                  <div className="detail-genres">
                    {getAnimeGenres(activeAnime.id).length > 0 ? (
                      getAnimeGenres(activeAnime.id).map((name) => (
                        <span key={name}>{name}</span>
                      ))
                    ) : (
                      <span>Anime</span>
                    )}
                  </div>

                  <h3>Synopsis</h3>
                  <p className="detail-synopsis">
                    {activeAnime.synopsis || 'No synopsis available yet.'}
                  </p>

                  <div className="detail-actions">
                    <button
                      className="primary-button"
                      onClick={() => openWatchPage(activeAnime, 1)}
                    >
                      <Play size={17} fill="currentColor" />
                      Watch Episodes
                    </button>

                    <button
                      className="details-favorite"
                      onClick={() => toggleFavorite(activeAnime.id)}
                    >
                      <Heart
                        size={17}
                        fill={
                          favorites.includes(String(activeAnime.id))
                            ? 'currentColor'
                            : 'none'
                        }
                      />
                      {favorites.includes(String(activeAnime.id))
                        ? 'Remove Favorite'
                        : 'Add to Favorites'}
                    </button>
                  </div>
                </div>
              </div>

              <section className="detail-extra">
                <p className="eyebrow">START WATCHING</p>
                <h2>Ready to watch?</h2>
                <p>
                  Open the episode page to watch episodes and browse
                  the available episode list.
                </p>
                <button
                  className="primary-button"
                  onClick={() => openWatchPage(activeAnime, 1)}
                >
                  <Play size={17} fill="currentColor" />
                  Go to Episode 1
                </button>
              </section>
            </>
          )}
        </main>
      )}

      {/* SEPARATE EPISODE WATCH PAGE */}
      {isWatchPage && (
        <main className="watch-page page-view">
          {loading ? (
            <p className="status-message">Loading anime...</p>
          ) : !activeAnime ? (
            <div className="page-empty-state">
              <h2>Anime not found</h2>
              <button
                className="nav-button"
                onClick={() => goToPage('/anime')}
              >
                Back to Anime
              </button>
            </div>
          ) : (
            <>
              <button
                className="back-link"
                onClick={() => goToPage(`/anime/${activeAnime.id}`)}
              >
                <ArrowLeft size={17} />
                Back to Anime Details
              </button>

              <div className="watch-page-heading">
                <p className="eyebrow">NOW WATCHING</p>
                <h1>{activeAnime.title}</h1>
                <p>
                  Episode {activeEpisodeNumber}
                  {activeEpisode?.title ? ` — ${activeEpisode.title}` : ''}
                </p>
              </div>

              {apiLoading ? (
                <p className="status-message">Loading episodes...</p>
              ) : displayedEpisodes.length === 0 ? (
                <div className="no-episodes">
                  <Play size={32} />
                  <h2>No Episodes Available</h2>
                  <p>
                    Episodes have not been added for this anime yet.
                  </p>
                  {apiError && (
                    <p className="error-message">
                      Episode service: {apiError}
                    </p>
                  )}
                  <button
                    className="secondary-button"
                    onClick={() => goToPage(`/anime/${activeAnime.id}`)}
                  >
                    Back to Anime Details
                  </button>
                </div>
              ) : (
                <div className="watch-layout">
                  {/* VIDEO PLAYER COLUMN */}
                  <section className="watch-player-column">
                    <div className="video-player-container watch-video-container">
                      {activeEpisodeLocked ? (
                        <div className="player-locked">
                          <Lock size={35} />
                          <h3>Episode Locked</h3>
                          <p>
                            This episode requires a {upgradePlan.toUpperCase()} plan.
                          </p>
                          <button
                            type="button"
                            onClick={() => goToPage('/subscription')}
                          >
                            Upgrade Plan
                          </button>
                        </div>
                      ) : activeAnime.api_id ? (
                        <iframe
                          className="anime-video"
                          src={`https://anime.playapi.cyou/embed?id=${activeAnime.api_id}&ep=${activeEpisodeNumber}`}
                          title={`${activeAnime.title} Episode ${activeEpisodeNumber}`}
                          width="100%"
                          height="450"
                          allowFullScreen
                          allow="autoplay; fullscreen"
                          style={{
                            border: 'none',
                            display: 'block'
                          }}
                        />
                      ) : activeEpisode?.video_url ? (
                        <video
                          className="anime-video"
                          controls
                          preload="metadata"
                          width="100%"
                        >
                          <source
                            src={activeEpisode.video_url}
                            type="video/mp4"
                          />
                          Your browser does not support video playback.
                        </video>
                      ) : (
                        <div className="player-locked">
                          <Play size={35} />
                          <h3>Player Unavailable</h3>
                          <p>
                            No video URL is available for this episode.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="watch-episode-information">
                      <p className="eyebrow">EPISODE INFORMATION</p>
                      <h2>
                        {activeEpisode?.title ||
                          `Episode ${activeEpisodeNumber}`}
                      </h2>

                      <p>
                        {activeEpisode?.overview ||
                          'No episode description available.'}
                      </p>

                      {activeEpisode?.air_date && (
                        <p className="episode-release-date">
                          Release date: {activeEpisode.air_date}
                        </p>
                      )}
                    </div>

                    <div className="episode-navigation">
                      <button
                        type="button"
                        className="episode-nav-button"
                        onClick={goToPreviousEpisode}
                        disabled={currentEpisodeIndex === 0}
                      >
                        <ChevronLeft size={18} />
                        Previous Episode
                      </button>

                      <span className="episode-counter">
                        Episode {activeEpisodeNumber} of {displayedEpisodes.length}
                      </span>

                      <button
                        type="button"
                        className="episode-nav-button"
                        onClick={goToNextEpisode}
                        disabled={
                          currentEpisodeIndex >= displayedEpisodes.length - 1
                        }
                      >
                        Next Episode
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </section>

                  {/* EPISODE LIST COLUMN */}
                  <aside className="watch-episode-sidebar">
                    <div className="watch-sidebar-heading">
                      <div>
                        <p className="eyebrow">AVAILABLE CONTENT</p>
                        <h2>Episodes</h2>
                      </div>
                      <span>{displayedEpisodes.length}</span>
                    </div>

                    <div className="watch-episode-list">
                      {displayedEpisodes.map((episode, index) => {
                        const episodeNumber = Number(
                          episode.episode ?? episode.episode_number
                        )

                        const isLocked = episodeNumber > maxEpisodes
                        const isActive =
                          episodeNumber === activeEpisodeNumber

                        return (
                          <button
                            type="button"
                            key={episode.id ?? `${episodeNumber}-${index}`}
                            className={`watch-episode-item ${
                              isActive ? 'watch-episode-active' : ''
                            } ${isLocked ? 'watch-episode-locked' : ''}`}
                            onClick={() => selectEpisode(episodeNumber)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              width: '100%',
                              minWidth: 0,
                              padding: '10px',
                              marginBottom: '9px',
                              boxSizing: 'border-box',
                              textAlign: 'left',
                              borderRadius: '8px',
                              border: isActive
                                ? '1px solid #8793a5'
                                : '1px solid #30343c',
                              background: isActive
                                ? '#202630'
                                : '#111419',
                              boxShadow: isActive
                                ? '0 0 0 1px rgba(135,147,165,0.12)'
                                : 'none',
                              transition: 'background 0.2s ease, border-color 0.2s ease'
                            }}
                          >
                            <span
                              className="watch-episode-thumbnail"
                              style={{
                                display: 'block',
                                width: 'clamp(72px, 25vw, 130px)',
                                aspectRatio: '13 / 7.5',
                                flex: '0 0 clamp(72px, 25vw, 130px)',
                                overflow: 'hidden',
                                borderRadius: '5px',
                                background: '#252932',
                                position: 'relative'
                              }}
                            >
                              {episode.still ? (
                                <img
                                  src={episode.still}
                                  alt={`Episode ${episodeNumber}`}
                                  loading="lazy"
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    display: 'block'
                                  }}
                                />
                              ) : (
                                <span
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#9299a6',
                                    fontSize: '11px',
                                    fontWeight: 700
                                  }}
                                >
                                  NO IMAGE
                                </span>
                              )}

                              {isActive && (
                                <span
                                  style={{
                                    position: 'absolute',
                                    inset: 0,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: 'rgba(5, 8, 13, 0.48)',
                                    color: '#fff'
                                  }}
                                >
                                  <Play size={22} fill="currentColor" />
                                </span>
                              )}
                            </span>

                            <span
                              className="watch-episode-number"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flex: '0 0 28px',
                                width: '28px',
                                height: '28px',
                                borderRadius: '5px',
                                background: isActive ? '#dce2eb' : '#252a33',
                                color: isActive ? '#101318' : '#d3d8e1',
                                fontSize: '10px',
                                fontWeight: 800
                              }}
                            >
                              {isLocked ? (
                                <Lock size={14} />
                              ) : (
                                String(episodeNumber).padStart(2, '0')
                              )}
                            </span>

                            <span
                              className="watch-episode-text"
                              style={{
                                display: 'flex',
                                flex: '1 1 auto',
                                flexDirection: 'column',
                                justifyContent: 'center',
                                gap: '5px',
                                minWidth: 0,
                                overflow: 'hidden'
                              }}
                            >
                              <strong
                                style={{
                                  display: 'block',
                                  color: isActive ? '#fff' : '#e5e7eb',
                                  fontSize: '12px',
                                  fontWeight: 800,
                                  lineHeight: 1.3
                                }}
                              >
                                Episode {episodeNumber}
                                {isActive ? ' · PLAYING' : ''}
                              </strong>

                              <span
                                style={{
                                  display: '-webkit-box',
                                  overflow: 'hidden',
                                  color: '#aeb5c1',
                                  fontSize: '11px',
                                  lineHeight: 1.4,
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflowWrap: 'anywhere'
                                }}
                              >
                                {episode.title || `Episode ${episodeNumber}`}
                              </span>
                            </span>

                            {isLocked && (
                              <span
                                className="episode-lock-label"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flex: '0 0 auto',
                                  padding: '5px 7px',
                                  border: '1px solid #5a4b3b',
                                  borderRadius: '4px',
                                  background: '#292117',
                                  color: '#e2bd8b',
                                  fontSize: '9px',
                                  fontWeight: 800,
                                  letterSpacing: '0.4px',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                LOCKED
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>

                    <div className="watch-sidebar-plan">
                      <p>
                        Your plan: <strong>{currentPlan.toUpperCase()}</strong>
                      </p>
                      {currentPlan !== 'premium' && (
                        <button
                          type="button"
                          onClick={() => goToPage('/subscription')}
                        >
                          Upgrade Plan <ChevronRight size={15} />
                        </button>
                      )}
                    </div>
                  </aside>
                </div>
              )}
            </>
          )}
        </main>
      )}

      {/* FAVORITES PAGE */}
      {currentPage === '/favorites' && (
        <main className="content-section page-view favorites-section">
          <div className="page-view-heading">
            <p className="eyebrow">YOUR PERSONAL COLLECTION</p>
            <h1>
              <Heart size={30} /> My Favorites
            </h1>
            <p>Your saved anime, all in one place.</p>
          </div>

          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR COLLECTION</p>
              <h2>Saved Anime</h2>
            </div>
            <span className="saved-count">
              {favoriteAnime.length} saved
            </span>
          </div>

          {favoriteAnime.length > 0 ? (
            <div className="anime-grid">
              {favoriteAnime.map((anime) => (
                <AnimeCard anime={anime} key={anime.id} />
              ))}
            </div>
          ) : (
            <div className="empty-favorites page-empty-state">
              <Heart size={35} />
              {user ? (
                <>
                  <p>You haven't saved any anime yet.</p>
                  <button
                    type="button"
                    className="nav-button"
                    onClick={() => goToPage('/anime')}
                  >
                    Browse Anime
                  </button>
                </>
              ) : (
                <>
                  <p>Log in to save your favorite anime.</p>
                  <button
                    type="button"
                    className="nav-button"
                    onClick={openLogin}
                  >
                    <LogIn size={16} />
                    Login to Favorites
                  </button>
                </>
              )}
            </div>
          )}
        </main>
      )}

      
      {/* SUBSCRIPTION PAGE */}
      {currentPage === '/subscription' && (
        <main className="plans-section page-view">
          {showExpirationReminder && (
  <div className="subscription-expiration-alert">
    <h3>⚠️ Subscription Expiring Soon!</h3>
    <p>
      Your {subscription.plan.toUpperCase()} subscription will expire on{' '}
      {new Date(subscription.expires_at).toLocaleDateString()}.
    </p>
    <p>Renew your subscription to continue enjoying all episodes!</p>
  </div>
)}
          <div className="plans-intro page-view-heading">
            <p className="eyebrow">LOXADA ANIME MEMBERSHIP</p>
            <h1>
              <Crown size={30} /> My Subscription
            </h1>
            <p>Manage your membership and enjoy more anime.</p>
          </div>

          {user && subscription && (
            <section
              style={{
                maxWidth: '850px',
                margin: '0 auto 40px',
                padding: '25px',
                borderRadius: '14px',
                border: '1px solid #343d4b',
                background: '#171b23',
                textAlign: 'left'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <p className="eyebrow">YOUR CURRENT MEMBERSHIP</p>

                <span
                  style={{
                    padding: '7px 12px',
                    borderRadius: '20px',
                    background:
                      subscription.status === 'active'
                        ? 'rgba(46, 204, 113, 0.15)'
                        : 'rgba(230, 170, 70, 0.15)',
                    color:
                      subscription.status === 'active'
                        ? '#65df9b'
                        : '#e8bd73',
                    fontSize: '11px',
                    fontWeight: 800
                  }}
                >
                  {subscription.status?.toUpperCase() || 'UNKNOWN'}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  margin: '15px 0 20px'
                }}
              >
                <div
                  style={{
                    width: '55px',
                    height: '55px',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '12px',
                    background: '#29243A',
                    color: '#e8c66a'
                  }}
                >
                  <Crown size={28} />
                </div>

                <div>
                  <h2 style={{ margin: 0, color: '#fff' }}>
                    {currentPlan.toUpperCase()} PLAN
                  </h2>
                  <p style={{ margin: '5px 0 0', color: '#aeb7c5' }}>
                    Your current LOXADA ANIME membership
                  </p>
                </div>
              </div>

              <div
                style={{
                  borderTop: '1px solid #343b48',
                  paddingTop: '15px',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '15px'
                }}
              >
                <div>
                  <span style={{ color: '#aeb7c5', fontSize: '12px' }}>
                    Subscription Status
                  </span>
                  <p style={{ color: '#fff', fontWeight: 700 }}>
                    {subscription.status === 'active'
                      ? 'Active Membership'
                      : subscription.status?.toUpperCase() || 'Unknown'}
                  </p>
                </div>

                <div>
                  <span style={{ color: '#aeb7c5', fontSize: '12px' }}>
                    Episode Access
                  </span>
                  <p style={{ color: '#fff', fontWeight: 700 }}>
                    {currentPlan === 'premium'
                      ? 'All available episodes'
                      : currentPlan === 'standard'
                        ? 'First 5 episodes'
                        : 'First episode'}
                  </p>
                </div>
              </div>

              {subscription.status === 'active' && (
                <p
                  style={{
                    margin: '15px 0 0',
                    color: '#65df9b',
                    fontSize: '13px'
                  }}
                >
                  ✓ Your membership is active. Enjoy watching!
                </p>
              )}
            </section>
          )}

          {user && (
  <section className="payment-history-section">
    <h2>Payment History</h2>
    <p>View your previous subscription payment requests.</p>

    {paymentHistory.length === 0 ? (
      <p>No payment history yet.</p>
    ) : (
      <div className="payment-history-list">
        {paymentHistory.map((payment) => (
          <div className="payment-history-card" key={payment.id}>
            <h3>{payment.plan.toUpperCase()} Plan</h3>

            <p>
              Amount: ₱{Number(payment.amount).toLocaleString()}
            </p>

            <p>
              Payment Method: {payment.payment_method}
            </p>

            <p>
              Reference: {payment.reference_number}
            </p>

            <p>
              Date: {payment.created_at
                ? new Date(payment.created_at).toLocaleDateString()
                : 'Not available'}
            </p>

            <p>
              <p>
  Status:{' '}
  <span className={`payment-status ${payment.status.toLowerCase()}`}>
    {payment.status.toUpperCase()}
  </span>
</p>
            </p>
          </div>
        ))}
      </div>
    )}
  </section>
)}

          {!user && (
            <p className="payment-status">
              Please log in to view and manage your subscription.
            </p>
          )}

          <div className="section-heading">
            <div>
              <p className="eyebrow">MEMBERSHIP OPTIONS</p>
              <h2>
                {currentPlan === 'premium'
                  ? 'Your Premium Membership'
                  : 'Explore Other Plans'}
              </h2>
            </div>
          </div>

          <div className="plans-container">
            <div className="plan-card">
              <h3>Free</h3>
              <h2>₱0</h2>
              <p>Basic anime access</p>
              <p>First episode access</p>
              <p>Standard quality</p>

              <button
                disabled={currentPlan === 'free'}
                onClick={() => choosePlan('free')}
              >
                {currentPlan === 'free' ? 'Your Current Plan' : 'Choose Free'}
              </button>
            </div>

            <div className="plan-card">
              <h3>Standard</h3>
              <h2>₱99 <small>/ month</small></h2>
              <p>More anime and episodes</p>
              <p>First 5 episodes</p>
              <p>HD video quality</p>

              <button
                disabled={currentPlan === 'standard'}
                onClick={() => choosePlan('standard')}
              >
                {currentPlan === 'standard'
                  ? 'Your Current Plan'
                  : currentPlan === 'premium'
                    ? 'Premium Includes This'
                    : 'Upgrade to Standard'}
              </button>
            </div>

            <div className="plan-card premium">
              <div className="plan-tag">
                <Crown size={14} /> PREMIUM
              </div>
              <h3>Premium</h3>
              <h2>₱199 <small>/ month</small></h2>
              <p>Full anime catalog</p>
              <p>All available episodes</p>
              <p>Highest available quality</p>

              <button
                disabled={currentPlan === 'premium'}
                onClick={() => choosePlan('premium')}
              >
                {currentPlan === 'premium'
                  ? 'Your Current Plan'
                  : 'Upgrade to Premium'}
              </button>
            </div>
          </div>

          {paymentMessage && !showPayment && (
            <p className="payment-status">{paymentMessage}</p>
          )}
        </main>
      )}


      {/* LOGIN AND REGISTER */}
      {showAuth && (
        <div
          className="auth-overlay"
          onClick={() => setShowAuth(false)}
        >
          <div
            className="auth-box"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="auth-close"
              onClick={() => setShowAuth(false)}
              aria-label="Close login"
            >
              <X size={20} />
            </button>

            <p className="eyebrow">LOXADA ANIME ACCOUNT</p>
            <h2>{isRegistering ? 'Create Account' : 'Welcome Back'}</h2>
            <p>
              {isRegistering
                ? 'Join the LOXADA ANIME community.'
                : 'Log in to continue watching.'}
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                handleAuth()
              }}
            >
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Password (minimum 6 characters)"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={6}
                required
              />

              {!isRegistering && (
                <button
                  type="button"
                  className="forgot-password-button"
                  onClick={sendPasswordReset}
                  disabled={sendingReset}
                >
                  {sendingReset ? 'Sending...' : 'Forgot Password?'}
                </button>
              )}

              {authError && <p className="auth-error">{authError}</p>}
              {authMessage && <p className="auth-message">{authMessage}</p>}

              <button type="submit" className="auth-submit">
                {isRegistering ? 'Create Account' : 'Log In'}
              </button>
            </form>

            <p className="auth-switch">
              {isRegistering
                ? 'Already have an account?'
                : "Don't have an account?"}
              <button
                onClick={() => {
                  setIsRegistering(!isRegistering)
                  setAuthError('')
                  setAuthMessage('')
                }}
              >
                {isRegistering ? 'Log In' : 'Register'}
              </button>
            </p>
          </div>
        </div>
      )}

      {/* PAYMENT CHECKOUT */}
      {showPayment && selectedPlan && (
        <div className="payment-overlay">
          <div className="payment-box redesigned-payment-box">
            <button
              className="payment-close"
              onClick={() => setShowPayment(false)}
              disabled={submittingPayment}
              aria-label="Close checkout"
            >
              <X size={20} />
            </button>

            <div className="checkout-header">
              <p className="eyebrow">LOXADA ANIME MEMBERSHIP</p>
              <h2>Complete Your Subscription</h2>
              <p>One more step to enjoy more anime.</p>
            </div>

            <div className="checkout-summary redesigned-summary">
              <div>
                <span className="checkout-summary-label">SELECTED MEMBERSHIP</span>
                <h3>{selectedPlan.toUpperCase()}</h3>
                <span className="checkout-summary-duration">30 days of access</span>
              </div>
              <div className="checkout-price">
                <strong>
                  {selectedPlan === 'standard' ? '₱99' : '₱199'}
                </strong>
                <span>/ month</span>
              </div>
            </div>

            <div className="checkout-section">
              <div className="checkout-section-heading">
                <span className="checkout-step">01</span>
                <div>
                  <h3>Choose Payment Method</h3>
                  <p>Select where you will send your payment.</p>
                </div>
              </div>

              <div className="payment-method-options redesigned-methods">
                {[
                  { id: 'gcash', name: 'GCash', symbol: 'G' },
                  { id: 'maya', name: 'Maya', symbol: 'M' },
                  { id: 'bank_transfer', name: 'Bank Transfer', symbol: 'B' }
                ].map((method) => (
                  <button
                    type="button"
                    key={method.id}
                    className={
                      paymentMethod === method.id
                        ? 'payment-method-option redesigned-method active'
                        : 'payment-method-option redesigned-method'
                    }
                    onClick={() => setPaymentMethod(method.id)}
                    disabled={submittingPayment}
                  >
                    <span className="method-symbol">{method.symbol}</span>
                    <span>{method.name}</span>
                    <span className="method-check">
                      {paymentMethod === method.id ? '✓' : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="payment-instructions redesigned-instructions">
              <div className="instructions-heading">
                <span className="instructions-icon">₱</span>
                <div>
                  <h3>
                    {paymentMethod === 'bank_transfer'
                      ? 'Bank Transfer Details'
                      : paymentMethod === 'gcash'
                        ? 'GCash Payment Details'
                        : 'Maya Payment Details'}
                  </h3>
                  <span>OFFICIAL PAYMENT INFORMATION</span>
                </div>
              </div>

              <p className="account-placeholder">
                Official receiving account details will be displayed here.
              </p>

              <div className="payment-warning">
                <span>!</span>
                <p>
                  Do not send money until the official receiving account
                  details are displayed.
                </p>
              </div>
            </div>

            <div className="checkout-section">
              <div className="checkout-section-heading">
                <span className="checkout-step">02</span>
                <div>
                  <h3>Payment Verification</h3>
                  <p>Enter your transaction details below.</p>
                </div>
              </div>

              <label className="checkout-label" htmlFor="payment-reference">
                Payment Reference Number
              </label>
              <input
                id="payment-reference"
                className="checkout-input"
                value={paymentReference}
                onChange={(event) =>
                  setPaymentReference(event.target.value)
                }
                placeholder="Enter your payment reference number"
                disabled={submittingPayment}
              />

              <label className="checkout-label" htmlFor="payment-receipt">
                Upload Payment Receipt
              </label>

              <label
                className="receipt-upload-area"
                htmlFor="payment-receipt"
              >
                <span className="receipt-upload-icon">↑</span>
                <strong>
                  {paymentReceipt ? 'Receipt selected' : 'Choose your receipt'}
                </strong>
                <span>
                  {paymentReceipt
                    ? paymentReceipt.name
                    : 'Click to browse your files'}
                </span>
                <small>JPG, PNG, WEBP or PDF · Maximum 5 MB</small>
              </label>

              <input
                id="payment-receipt"
                className="receipt-hidden-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(event) =>
                  setPaymentReceipt(event.target.files?.[0] || null)
                }
                disabled={submittingPayment}
              />
            </div>

            <div className="checkout-security-note">
              <span>✓</span>
              <p>
                Your subscription will only activate after an administrator
                verifies and approves your payment.
              </p>
            </div>

            {paymentMessage && (
              <p className="payment-status">{paymentMessage}</p>
            )}

            <button
              className="checkout-pay-button redesigned-submit"
              onClick={handleDemoPayment}
              disabled={submittingPayment}
            >
              {submittingPayment
                ? 'Submitting Payment...'
                : 'Submit Payment for Approval'}
            </button>

            <p className="checkout-footer-note">
              SECURE PAYMENT SUBMISSION · LOXADA ANIME
            </p>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="footer">
        <button
          type="button"
          className="logo"
          onClick={() => goToPage('/')}
        >
          LOXADA<span>ANIME</span>
        </button>
        <p>Discover. Explore. Enjoy.</p>
        <p>© 2026 LOXADA ANIME. All rights reserved.</p>
      </footer>
    </div>
  )
}

// PROFILE DROPDOWN BUTTON STYLE
const profileMenuButtonStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  width: '100%',
  padding: '11px 10px',
  border: 'none',
  borderRadius: '7px',
  background: 'transparent',
  color: '#e5e7eb',
  fontSize: '13px',
  textAlign: 'left',
  cursor: 'pointer'
}

export default App