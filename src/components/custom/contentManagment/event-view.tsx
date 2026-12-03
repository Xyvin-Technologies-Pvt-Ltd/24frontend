import { useState, useEffect } from "react"
import * as XLSX from "xlsx"
import JSZip from "jszip"
import axios from "axios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { TopBar } from "@/components/custom/top-bar"
import { MediaFolderView } from "@/components/custom/contentManagment/media-folder-view"
import { AddFolderModal } from "@/components/custom/contentManagment/add-folder-modal"
import { EditFolderModal } from "@/components/custom/contentManagment/edit-folder-modal"
import { UploadMediaModal } from "@/components/custom/contentManagment/upload-media-modal"
import { ConfirmationModal } from "@/components/custom/confirmation-modal"
import { ToastContainer } from "@/components/ui/toast"
import { NotifyRsvpModal } from "@/components/custom/contentManagment/notify-rsvp-modal"
import { useEvent, useNotifyRSVPMembers } from "@/hooks/useEvents"
import { useToast } from "@/hooks/useToast"
import {
  useFoldersByEventId,
  useCreateFolder,
  useUpdateFolder,
  useDeleteFolder
} from "@/hooks/useFolders"
import { folderService } from "@/services/folderService"
import type { MultilingualField } from "@/types/event"
import {
  Search,
  MapPin,
  Calendar,
  Download,
  ChevronLeft,
  ChevronRight,
  Eye,
  Folder,
  MoreHorizontal,
  Plus,
  Loader2,
  Edit,
  Trash2,
  Send,
} from "lucide-react"

// Helper function to safely get English text from multilingual fields
const getEnglishText = (text: string | MultilingualField | undefined): string => {
  if (!text) return 'N/A'

  if (typeof text === 'string') {
    return text
  }

  if (typeof text === 'object' && text !== null) {
    return text.en || text.ml || 'N/A'
  }

  return 'N/A'
}

// Helper function to handle localized strings (for table display - English only)
const getLocalizedText = (text: any): string => {
  if (typeof text === 'string') {
    return text
  }
  if (typeof text === 'object' && text !== null) {
    // Handle localized objects like {en: "English", ml: "Malayalam"}
    return text.en || text.ml || Object.values(text)[0] || ''
  }
  return text || ''
}

interface EventViewProps {
  onBack: () => void
  eventId?: string
}

export function EventView({ onBack, eventId }: EventViewProps) {
  // ALL HOOKS MUST BE CALLED FIRST - BEFORE ANY CONDITIONAL LOGIC
  const { toasts, removeToast, error: showError, success: showSuccess } = useToast()

  const [activeTab, setActiveTab] = useState("guests-list")
  const [searchTerm, setSearchTerm] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  // RSVP list → select members and message them
  const [selectedRsvpIds, setSelectedRsvpIds] = useState<Set<string>>(new Set())
  const [isNotifyOpen, setIsNotifyOpen] = useState(false)
  const notifyMutation = useNotifyRSVPMembers()
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [selectedFolder, setSelectedFolder] = useState<{ id: string, name: string } | null>(null)
  const [isAddFolderModalOpen, setIsAddFolderModalOpen] = useState(false)
  const [isEditFolderModalOpen, setIsEditFolderModalOpen] = useState(false)
  const [isUploadMediaModalOpen, setIsUploadMediaModalOpen] = useState(false)
  const [isDeleteConfirmModalOpen, setIsDeleteConfirmModalOpen] = useState(false)
  const [editingFolder, setEditingFolder] = useState<any>(null)
  const [deletingFolder, setDeletingFolder] = useState<any>(null)
  const [isDownloadingZip, setIsDownloadingZip] = useState(false)

  // TanStack Query hooks
  const { data: eventResponse, isLoading: eventLoading, error: eventError } = useEvent(eventId || '')

  // Folder hooks
  const {
    data: foldersResponse,
    isLoading: foldersLoading,
    error: foldersError
  } = useFoldersByEventId(eventId || '', {
    page_no: 1,
    limit: 100,
    search: searchTerm
  })

  const createFolderMutation = useCreateFolder()
  const updateFolderMutation = useUpdateFolder()
  const deleteFolderMutation = useDeleteFolder()

  // Handle error toast messages - must be called unconditionally
  useEffect(() => {
    if (eventError) {
      const isAuthError = (eventError as any)?.response?.status === 401
      const isPermissionError = (eventError as any)?.response?.status === 403

      if (isAuthError) {
        showError('Your session has expired. Please refresh the page to log in again.')
      } else if (isPermissionError) {
        showError("You don't have permission to view this event.")
      } else {
        showError('Error loading event details. Please try again.')
      }
    }

    if (foldersError) {
      showError('Error loading folders. Please try again.')
    }
  }, [eventError, foldersError, showError])

  // Reset page when switching tabs or searching - must be called unconditionally
  useEffect(() => {
    setCurrentPage(1)
  }, [activeTab, searchTerm])

  // Selection only applies to the RSVP list
  useEffect(() => {
    setSelectedRsvpIds(new Set())
  }, [activeTab])

  // NOW WE CAN HAVE CONDITIONAL LOGIC AND EARLY RETURNS
  const eventData = eventResponse?.data

  const formatTime = (dateString: string) => {
    // Convert UTC date to local timezone for display
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return 'Invalid Time'
    
    const hours = date.getHours()
    const minutes = date.getMinutes()
    
    // Convert to 12-hour format
    const hour12 = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours
    const period = hours >= 12 ? 'PM' : 'AM'
    
    return `${hour12.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')} ${period}`
  }

  const formatDateRange = (startDate: string, endDate: string) => {
    // Convert UTC date to local timezone for display
    const date = new Date(startDate)
    if (isNaN(date.getTime())) return 'Invalid Date'
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December']
    const startMonth = monthNames[date.getMonth()]
    const startDay = date.getDate()
    const startTime = formatTime(startDate)
    const endTime = formatTime(endDate)

    return `${startMonth} ${startDay} • ${startTime}-${endTime}`
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "live":
        return <Badge className="bg-red-100 text-red-600 hover:bg-red-200 text-xs px-3 py-1 rounded-full">Live</Badge>
      case "upcomming":
      case "pending":
        return <Badge className="bg-blue-100 text-blue-600 hover:bg-blue-200 text-xs px-3 py-1 rounded-full">Upcoming</Badge>
      case "completed":
        return <Badge className="bg-green-100 text-green-600 hover:bg-green-200 text-xs px-3 py-1 rounded-full">Completed</Badge>
      case "cancelled":
        return <Badge className="bg-gray-100 text-gray-600 hover:bg-gray-200 text-xs px-3 py-1 rounded-full">Cancelled</Badge>
      case "rejected":
        return <Badge className="bg-red-100 text-red-600 hover:bg-red-200 text-xs px-3 py-1 rounded-full">Rejected</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full">{status}</Badge>
    }
  }

  // Handle folder view navigation
  const handleViewFolder = (folderId: string, folderName: string) => {
    setSelectedFolder({ id: folderId, name: folderName })
  }

  const handleBackFromFolder = () => {
    setSelectedFolder(null)
  }

  const handleAddFolder = () => {
    setIsAddFolderModalOpen(true)
  }

  const handleSaveFolder = async (folderName: string) => {
    if (!eventId) return

    try {
      await createFolderMutation.mutateAsync({
        name: folderName,
        event: eventId
      })
      showSuccess('Folder created successfully!')
      setIsAddFolderModalOpen(false)
    } catch (error) {
      showError('Failed to create folder. Please try again.')
    }
  }

  const handleEditFolder = (folder: any) => {
    setEditingFolder(folder)
    setIsEditFolderModalOpen(true)
  }

  const handleUpdateFolder = async (folderName: string) => {
    if (!editingFolder) return

    try {
      await updateFolderMutation.mutateAsync({
        id: editingFolder._id,
        folderData: { name: folderName }
      })
      showSuccess('Folder updated successfully!')
      setIsEditFolderModalOpen(false)
      setEditingFolder(null)
    } catch (error) {
      showError('Failed to update folder. Please try again.')
    }
  }

  const handleDeleteFolder = (folder: any) => {
    setDeletingFolder(folder)
    setIsDeleteConfirmModalOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deletingFolder) return

    try {
      await deleteFolderMutation.mutateAsync(deletingFolder._id)
      showSuccess('Folder deleted successfully!')
      setIsDeleteConfirmModalOpen(false)
      setDeletingFolder(null)
    } catch (error) {
      showError('Failed to delete folder. Please try again.')
    }
  }



  const handleUploadFiles = async (urls: string[]) => {
    try {
      // Prepare files data for adding to public folder
      const uploadedFilesData = urls.map(url => ({
        type: url.toLowerCase().includes('.mp4') ||
          url.toLowerCase().includes('.mov') ||
          url.toLowerCase().includes('.avi') ? 'video' as const : 'image' as const,
        url: url
      }))

      // For now, we'll just show success - you might want to add to a specific folder
      console.log('Uploaded files:', uploadedFilesData)
      showSuccess(`${urls.length} file(s) uploaded successfully!`)
      setIsUploadMediaModalOpen(false)

    } catch (error) {
      showError('Failed to upload files. Please try again.')
    }
  }

  if (eventLoading) {
    return (
      <div className="flex flex-col h-screen">
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <TopBar />
        <div className="flex-1 pt-[100px] p-8 bg-gray-50 flex items-center justify-center">
          <div className="flex items-center">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            Loading event details...
          </div>
        </div>
      </div>
    )
  }

  if (eventError || !eventData) {
    const isAuthError = (eventError as any)?.response?.status === 401
    const isPermissionError = (eventError as any)?.response?.status === 403

    return (
      <div className="flex flex-col h-screen">
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <TopBar />
        <div className="flex-1 pt-[100px] p-8 bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <p className="text-red-600 mb-4">
              {isAuthError
                ? "Your session has expired. Please refresh the page to log in again."
                : isPermissionError
                  ? "You don't have permission to view this event."
                  : "Error loading event details"}
            </p>
            <div className="space-x-4">
              <Button onClick={onBack} variant="outline">Go Back</Button>
              {isAuthError && (
                <Button onClick={() => window.location.reload()}>
                  Refresh Page
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Show media folder view if a folder is selected
  if (selectedFolder) {
    return <MediaFolderView onBack={handleBackFromFolder} folderId={selectedFolder.id} folderName={selectedFolder.name} />
  }

  // Get real data from event API response
  const folders = foldersResponse?.data || []
  const speakers = eventData?.speakers || []
  const guests = eventData?.guests || []
  const rsvpMembers = eventData?.rsvp || []
  const attendees = eventData?.attendence || []
  const coordinators = eventData?.coordinators || []

  // Get English text from multilingual fields
  const eventName = getEnglishText(eventData?.event_name)
  const eventDescription = getEnglishText(eventData?.description)
  const organiserName = getEnglishText(eventData?.organiser_name)
  const venue = getEnglishText(eventData?.venue)

  // Helper function to format folder data for display
  const formatFolderSize = (folder: any) => {
    const totalFiles = (folder.image_count || 0) + (folder.video_count || 0)
    return totalFiles > 0 ? `${totalFiles} files` : '0 files'
  }

  const formatFolderDate = (dateString: string) => {
    // Parse UTC string directly without timezone conversion
    const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (!match) return 'Invalid Date'
    const [, year, month, day] = match
    return `${day}/${month}/${year}`
  }

  // Filter data based on search term and active tab
  const filteredSpeakers = speakers.filter(speaker => {
    const speakerName = getLocalizedText(speaker.name)
    const speakerDesignation = getLocalizedText(speaker.designation)
    return speakerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      speakerDesignation.toLowerCase().includes(searchTerm.toLowerCase())
  })

  const filteredGuests = guests.filter(guest => {
    const guestName = getLocalizedText(guest.name)
    const guestDesignation = getLocalizedText(guest.designation)
    const guestRole = getLocalizedText(guest.role)
    return guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      guestDesignation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      guestRole.toLowerCase().includes(searchTerm.toLowerCase())
  })

  const filteredRSVPMembers = rsvpMembers.filter(member =>
    (member.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (member.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (member.phone || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (member.member_id || "").toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Select all = every RSVP member matching the current search (all pages)
  const selectableRsvpIds = filteredRSVPMembers.filter((m: any) => m?._id).map((m: any) => String(m._id))
  const allRsvpSelected = selectableRsvpIds.length > 0 && selectableRsvpIds.every((id) => selectedRsvpIds.has(id))
  const someRsvpSelected = !allRsvpSelected && selectableRsvpIds.some((id) => selectedRsvpIds.has(id))

  const toggleRsvpMember = (id: string) => {
    setSelectedRsvpIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAllRsvp = () => {
    setSelectedRsvpIds((prev) => {
      const next = new Set(prev)
      if (allRsvpSelected) selectableRsvpIds.forEach((id) => next.delete(id))
      else selectableRsvpIds.forEach((id) => next.add(id))
      return next
    })
  }

  const handleSendRsvpMessage = async ({ title, message }: { title: string; message: string }) => {
    if (!eventId || selectedRsvpIds.size === 0) return
    const everyone = rsvpMembers.length > 0 && rsvpMembers.every((m: any) => selectedRsvpIds.has(String(m._id)))
    try {
      const res = await notifyMutation.mutateAsync({
        id: eventId,
        payload: everyone
          ? { select_all: true, title, message }
          : { user_ids: Array.from(selectedRsvpIds), title, message },
      })
      const push = res.data?.push
      const noDevice = push?.no_device ? ` ${push.no_device} without the app installed will only see it in-app.` : ""
      showSuccess(res.message || "Message sent", `Push delivered to ${push?.sent ?? 0} device${push?.sent === 1 ? "" : "s"}.${noDevice}`)
      setIsNotifyOpen(false)
      setSelectedRsvpIds(new Set())
    } catch (err: any) {
      showError(err?.response?.data?.message || "Failed to send message. Please try again.")
    }
  }

  const filteredAttendees = attendees.filter(attendee =>
    (attendee.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (attendee.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (attendee.phone || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (attendee.member_id || "").toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredMediaFolders = folders.filter(folder =>
    folder.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getCurrentData = () => {
    switch (activeTab) {
      case "rsvp-list":
        return filteredRSVPMembers
      case "participants-list":
        return filteredAttendees
      case "media":
        return filteredMediaFolders
      default: // guests-list
        // Combine speakers and guests for the guests list
        return [...filteredSpeakers.map(s => ({ ...s, type: 'speaker' })), ...filteredGuests.map(g => ({ ...g, type: 'guest' }))]
    }
  }

  const handleDownload = async () => {
    let dataToExport: any[] = []
    let fileName = `${eventName || 'Event'}_${activeTab}.xlsx`

    const currentData = getCurrentData()

    if (activeTab === "guests-list") {
      dataToExport = currentData.map((guest: any) => ({
        Name: getLocalizedText(guest.name),
        Designation: getLocalizedText(guest.designation),
        Role: getLocalizedText(guest.role) || guest.type,
      }))
    } else if (activeTab === "rsvp-list" || activeTab === "participants-list") {
      dataToExport = currentData.map((member: any) => ({
        "Member Name": member.name,
        Email: member.email,
        "Phone Number": member.phone,
        "Member ID": member.member_id,
      }))
    } else if (activeTab === "media") {
      handleMediaDownload()
      return
    } else {
      // Logic for Media or other undefined tabs if necessary
      return
    }

    if (dataToExport.length === 0) {
      showError("No data to download.")
      return
    }

    const worksheet = XLSX.utils.json_to_sheet(dataToExport)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1")
    XLSX.writeFile(workbook, fileName)
  }

  const handleMediaDownload = async () => {
    if (!folders || folders.length === 0) {
      showError("No media folders to download.")
      return
    }

    setIsDownloadingZip(true)
    const zip = new JSZip()
    const eventFolderName = (eventName || 'Event_Media').replace(/[\/\\?%*:|"<>]/g, '-')
    const rootZip = zip.folder(eventFolderName)

    // Base URL for relative paths
    const API_BASE_URL = import.meta.env.VITE_BASE_URL

    try {
      // showSuccess("Generating ZIP file. Please wait...")
      console.log("Starting ZIP generation for event:", eventFolderName)

      let totalFilesAdded = 0

      // Process each folder
      const folderPromises = folders.map(async (folder: any) => {
        // Sanitize folder name
        const sanitizedFolderName = folder.name.replace(/[\/\\?%*:|"<>]/g, '-')
        console.log(`Processing folder: ${sanitizedFolderName} (${folder._id})`)

        try {
          // Fetch full folder details to get all files
          const fullFolderData = await folderService.getFolderById(folder._id)
          const files = fullFolderData.data.files || []

          console.log(`Found ${files.length} files in folder ${sanitizedFolderName}`)

          if (files.length === 0) return

          const currentZipFolder = rootZip?.folder(sanitizedFolderName)

          // Download each file in the folder using plain axios to avoid Auth header issues
          const filePromises = files.map(async (file: any) => {
            try {
              let fileUrl = file.url
              if (fileUrl.startsWith('/')) {
                fileUrl = `${API_BASE_URL}${fileUrl}`
              }

              console.log(`Fetching file: ${fileUrl}`)

              // Use plain axios instance instead of api instance to avoid Authorization/API-key headers
              // which often break S3 signed URLs or cause CORS failures if the origin doesn't allow Authorization.
              const response = await axios.get(fileUrl, {
                responseType: 'blob'
              })

              const blob = response.data

              // Get file name from URL or generic name, strip query params and sanitize
              let fileName = (fileUrl.split('/').pop() || `file_${file._id}`).split('?')[0]
              fileName = fileName.replace(/[\/\\?%*:|"<>]/g, '-')

              currentZipFolder?.file(fileName, blob)
              totalFilesAdded++
              console.log(`Added to ZIP: ${sanitizedFolderName}/${fileName}`)
            } catch (err) {
              console.error(`Failed to download file: ${file.url}`, err)
            }
          })

          await Promise.all(filePromises)
        } catch (err) {
          console.error(`Failed to fetch folder details for: ${folder.name}`, err)
        }
      })

      await Promise.all(folderPromises)

      // Final Check
      console.log(`Total files successfully added to ZIP: ${totalFilesAdded}`)

      if (totalFilesAdded === 0) {
        showError("No media files were found in any of the folders to download.")
        setIsDownloadingZip(false)
        return
      }

      // Generate and save ZIP
      console.log("Generating final ZIP blob...")
      const content = await zip.generateAsync({ type: "blob" })
      const link = document.createElement("a")
      link.href = URL.createObjectURL(content)
      link.download = `${eventFolderName}_media.zip`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      showSuccess(`ZIP file downloaded successfully with ${totalFilesAdded} files!`)
    } catch (error) {
      console.error("ZIP Generation Error:", error)
      showError("Failed to generate ZIP file. Please try again.")
    } finally {
      setIsDownloadingZip(false)
    }
  }

  const currentData = getCurrentData()
  const totalPages = Math.ceil(currentData.length / rowsPerPage)
  const startIndex = (currentPage - 1) * rowsPerPage
  const paginatedData = currentData.slice(startIndex, startIndex + rowsPerPage)

  return (
    <div className="flex flex-col h-screen min-w-0">
      <NotifyRsvpModal
        isOpen={isNotifyOpen}
        recipientCount={selectedRsvpIds.size}
        defaultTitle={eventName && eventName !== "N/A" ? eventName : "Event update"}
        isSending={notifyMutation.isPending}
        onClose={() => setIsNotifyOpen(false)}
        onSubmit={handleSendRsvpMessage}
      />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <TopBar />

      {/* Main content with top padding to account for fixed header */}
      <div className="flex-1 pt-[100px] bg-[#F8F9FA] overflow-y-auto">
        {/* Breadcrumb */}
        <div className="flex min-w-0 items-center text-sm text-gray-500 mb-6 px-6">
          <button
            onClick={onBack}
            className="shrink-0 hover:text-gray-700"
          >
            Content Management
          </button>
          <span className="mx-2 shrink-0">›</span>
          <span className="shrink-0">Events</span>
          <span className="mx-2 shrink-0">›</span>
          <span className="min-w-0 max-w-md truncate text-gray-900 font-medium" title={eventName || undefined}>{eventName || 'Event Details'}</span>
        </div>

        <div className="bg-white mx-6 rounded-lg shadow-sm">
          {/* Top Section - Two Equal Cards */}
          <div className="grid grid-cols-2 gap-8 p-8 pb-6">
            {/* Event Banner Card */}
            <div className="bg-[#F5F5F5] rounded-2xl p-3">
              <div className="flex gap-4 h-full">
                {/* Left side - Event Image */}
                <div className="flex">
                  <div className="relative w-full overflow-hidden">
                    <img
                      src={eventData?.banner_image || "/placeholder-banner.png"}
                      alt={`${eventName} Event Banner`}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        // Prevent infinite loop by setting to a known valid default
                        if ((e.target as HTMLImageElement).src.includes("placeholder-banner.png")) return;
                        (e.target as HTMLImageElement).src = "/placeholder-banner.png";
                      }}
                    />
                  </div>
                </div>

                {/* Right side - Event Details */}
                <div className="flex-1 flex flex-col justify-start space-y-3">
                  {getStatusBadge(eventData?.status || 'pending')}
                  <div className="flex items-center text-gray-600 text-sm">
                    <MapPin className="w-4 h-4 mr-2" />
                    {getLocalizedText(eventData?.type) === 'Offline' ? (venue || 'Venue TBD') : 'Online Event'}
                  </div>
                  <div className="flex items-center text-gray-600 text-sm">
                    <Calendar className="w-4 h-4 mr-2" />
                    {eventData?.event_start_date && eventData?.event_end_date
                      ? formatDateRange(eventData.event_start_date, eventData.event_end_date)
                      : 'Date TBD'
                    }
                  </div>
                </div>
              </div>
            </div>

            {/* Event Coordinators Card */}
            <div className="bg-[#F5F5F5] rounded-2xl p-6 h-64">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-700">Event Coordinators</h3>
                <Button variant="ghost" size="sm" className="p-1">
                  {/* <Eye className="w-4 h-4 text-gray-400" /> */}
                </Button>
              </div>

              {coordinators.length > 0 ? (
                <div className="space-y-3">
                  {coordinators.slice(0, 3).map((coordinator, index) => (
                    <div key={index} className="flex items-center">
                      <img
                        src={coordinator.image || "/Ellipse 3226.png"}
                        alt={coordinator.name}
                        className="w-10 h-10 rounded-full mr-3"
                        onError={(e) => {
                          // Prevent infinite loop
                          if ((e.target as HTMLImageElement).src.includes("Ellipse 3226.png")) return;
                          (e.target as HTMLImageElement).src = "/Ellipse 3226.png";
                        }}
                      />
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{coordinator.name}</p>
                        <p className="text-xs text-gray-500">{coordinator.designation}</p>
                      </div>
                    </div>
                  ))}
                  {coordinators.length > 3 && (
                    <p className="text-xs text-gray-500 mt-2">+{coordinators.length - 3} more coordinators</p>
                  )}
                </div>
              ) : (
                <div className="flex items-center">
                  <img
                    src="/Ellipse 3226.png"
                    alt="Default Coordinator"
                    className="w-10 h-10 rounded-full mr-3"
                  />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Event Coordinator</p>
                    <p className="text-xs text-gray-500">Event Manager</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Content Sections */}
          <div className="-space-y-5 px-4 pb-8">
            {/* Event Organiser */}
            <div className="bg-white rounded-lg p-6">
              <h3 className="text-sm font-medium text-gray-700 mb-4">Event Organiser</h3>
              <div className="flex items-center">
                <img
                  src="/Ellipse 3226.png"
                  alt={organiserName || "Event Organiser"}
                  className="w-10 h-10 rounded-full mr-3"
                />
                <div>
                  <p className="font-medium text-gray-900 text-sm">{organiserName || 'Event Organiser'}</p>
                  <p className="text-xs text-gray-500">Event Manager</p>
                </div>
              </div>
            </div>

            {/* About Event */}
            <div className="bg-white rounded-lg p-6">
              <h3 className="text-sm font-medium text-gray-700 mb-3">About Event</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                {eventDescription || 'No description available for this event.'}
              </p>
            </div>

            {/* Documents */}
            <div className="bg-white rounded-lg p-6">
              <h3 className="text-sm font-medium text-gray-700 mb-4">Documents</h3>
              {eventData?.attachments && eventData.attachments.length > 0 ? (
                <div className="space-y-3">
                  {eventData.attachments.map((attachment, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-[#F5F5F5] rounded-lg">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-red-500 rounded flex items-center justify-center mr-3">
                          <span className="text-white text-xs font-bold">PDF</span>
                        </div>
                        <span className="text-sm text-gray-900">
                          {attachment.split('/').pop() || `Document ${index + 1}`}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1"
                        onClick={() => window.open(attachment, '_blank')}
                      >
                        <Download className="w-4 h-4 text-gray-400" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-between p-3 bg-[#F5F5F5] rounded-lg">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-gray-400 rounded flex items-center justify-center mr-3">
                      <span className="text-white text-xs font-bold">--</span>
                    </div>
                    <span className="text-sm text-gray-500">No documents available</span>
                  </div>
                </div>
              )}
            </div>

            {/* Tabs Section */}
            <div className="bg-white rounded-lg p-6">
              {/* Tabs */}
              <div className="mb-6">
                <div className="flex border-b border-gray-200">
                  <button
                    onClick={() => setActiveTab("guests-list")}
                    className={`px-0 py-3 mr-8 border-b-2 text-sm font-medium ${activeTab === "guests-list"
                      ? "border-red-500 text-red-500"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                      }`}
                  >
                    Guests List
                  </button>
                  <button
                    onClick={() => setActiveTab("rsvp-list")}
                    className={`px-0 py-3 mr-8 border-b-2 text-sm font-medium ${activeTab === "rsvp-list"
                      ? "border-red-500 text-red-500"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                      }`}
                  >
                    RSVP list
                  </button>
                  <button
                    onClick={() => setActiveTab("participants-list")}
                    className={`px-0 py-3 mr-8 border-b-2 text-sm font-medium ${activeTab === "participants-list"
                      ? "border-red-500 text-red-500"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                      }`}
                  >
                    Participants list
                  </button>
                  <button
                    onClick={() => setActiveTab("media")}
                    className={`px-0 py-3 border-b-2 text-sm font-medium ${activeTab === "media"
                      ? "border-red-500 text-red-500"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                      }`}
                  >
                    Media
                  </button>
                </div>
              </div>

              {/* Search and Actions */}
              <div className="flex items-center justify-end mb-6">
                <div className="flex flex-wrap items-center justify-end gap-3">
                  {activeTab === "rsvp-list" && (
                    <Button
                      onClick={() => setIsNotifyOpen(true)}
                      disabled={selectedRsvpIds.size === 0}
                      className="bg-black hover:bg-gray-800 text-white rounded-full px-5 h-10 whitespace-nowrap disabled:opacity-40"
                      title={selectedRsvpIds.size === 0 ? "Select members to message" : undefined}
                    >
                      <Send className="w-4 h-4 mr-2 shrink-0" />
                      Send message
                      {selectedRsvpIds.size > 0 && (
                        <span className="ml-2 inline-flex min-w-[22px] justify-center rounded-full bg-white px-1.5 text-xs font-semibold text-black">
                          {selectedRsvpIds.size}
                        </span>
                      )}
                    </Button>
                  )}
                  <div className="relative w-64 xl:w-80" key="event-view-search-container">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="event-view-search"
                      key="event-view-search"
                      placeholder="Search members"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 border-gray-300 focus:border-gray-400 rounded-full h-10"
                    />
                  </div>

                  {activeTab === "media" ? (
                    <Button
                      onClick={handleDownload}
                      className="bg-[#F5F5F5] rounded-full h-10 w-10 p-0"
                      disabled={isDownloadingZip}
                    >
                      {isDownloadingZip ? (
                        <Loader2 className="w-4 h-4 text-gray-500 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4 text-gray-500" />
                      )}
                    </Button>
                  ) : (
                    <Button
                      onClick={handleDownload}
                      className="bg-black hover:bg-gray-800 text-white rounded-full px-6 h-10 whitespace-nowrap"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  )}
                  {activeTab === "media" && (
                    <>

                      <Button
                        onClick={handleAddFolder}
                        className="bg-black hover:bg-gray-800 text-white rounded-full px-6 h-10"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add New Folder
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Table — w-0 + min-w-full keeps a wide table scrolling inside this box instead of widening the page */}
              <div className="overflow-x-auto w-0 min-w-full">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      {activeTab === "rsvp-list" ? (
                        <>
                          <th className="w-10 py-3 pl-0 pr-3 text-left">
                            <input
                              type="checkbox"
                              aria-label="Select all RSVP members"
                              title="Select all"
                              className="h-4 w-4 cursor-pointer accent-black"
                              checked={allRsvpSelected}
                              ref={(el) => {
                                if (el) el.indeterminate = someRsvpSelected
                              }}
                              onChange={toggleAllRsvp}
                              disabled={selectableRsvpIds.length === 0}
                            />
                          </th>
                          <th className="text-left py-3 pl-0 pr-4 font-medium text-gray-500 text-sm">Member Name</th>
                          <th className="text-left py-3 pl-0 pr-4 font-medium text-gray-500 text-sm">Email</th>
                          <th className="text-left py-3 pl-0 pr-4 font-medium text-gray-500 text-sm whitespace-nowrap">Phone Number</th>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm whitespace-nowrap">Member ID</th>
                        </>
                      ) : activeTab === "participants-list" ? (
                        <>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Member Name</th>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Email</th>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Phone Number</th>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Member ID</th>
                        </>
                      ) : activeTab === "media" ? (
                        <>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Folder Name</th>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Last Modified</th>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">File Size</th>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Action</th>
                        </>
                      ) : (
                        <>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Name</th>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Designation</th>
                          <th className="text-left py-3 px-0 font-medium text-gray-500 text-sm">Role</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {activeTab === "rsvp-list" ? (
                      paginatedData.length > 0 ? (
                        (paginatedData as any[]).map((member, index) => (
                          <tr
                            key={member._id || index}
                            onClick={() => member._id && toggleRsvpMember(String(member._id))}
                            className={`border-b border-gray-100 cursor-pointer ${selectedRsvpIds.has(String(member._id)) ? "bg-gray-50" : "hover:bg-gray-50"}`}
                          >
                            <td className="w-10 py-4 pl-0 pr-3">
                              <input
                                type="checkbox"
                                aria-label={`Select ${member.name}`}
                                className="h-4 w-4 cursor-pointer accent-black align-middle"
                                checked={selectedRsvpIds.has(String(member._id))}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() => toggleRsvpMember(String(member._id))}
                                disabled={!member._id}
                              />
                            </td>
                            <td className="py-4 pl-0 pr-4">
                              <div className="flex items-center">
                                <img
                                  src={member.image || "/Ellipse 3226.png"}
                                  alt={member.name}
                                  className="w-8 h-8 rounded-full mr-3"
                                  onError={(e) => {
                                    // Prevent infinite loop
                                    if ((e.target as HTMLImageElement).src.includes("Ellipse 3226.png")) return;
                                    (e.target as HTMLImageElement).src = "/Ellipse 3226.png";
                                  }}
                                />
                                <span className="text-gray-900 text-sm whitespace-nowrap">{member.name}</span>
                              </div>
                            </td>
                            <td className="py-4 pl-0 pr-4 text-gray-600 text-sm">
                              <span className="block max-w-[220px] truncate" title={member.email || undefined}>{member.email || 'N/A'}</span>
                            </td>
                            <td className="py-4 pl-0 pr-4 text-gray-600 text-sm whitespace-nowrap">{member.phone || 'N/A'}</td>
                            <td className="py-4 px-0 text-gray-600 text-sm">{member.member_id || 'N/A'}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-gray-500">
                            No RSVP members found.
                          </td>
                        </tr>
                      )
                    ) : activeTab === "participants-list" ? (
                      paginatedData.length > 0 ? (
                        (paginatedData as any[]).map((attendee, index) => (
                          <tr
                            key={attendee._id || index}
                            className="border-b border-gray-100 hover:bg-gray-50"
                          >
                            <td className="py-4 px-0">
                              <div className="flex items-center">
                                <img
                                  src={attendee.image || "/Ellipse 3226.png"}
                                  alt={attendee.name}
                                  className="w-8 h-8 rounded-full mr-3"
                                  onError={(e) => {
                                    // Prevent infinite loop
                                    if ((e.target as HTMLImageElement).src.includes("Ellipse 3226.png")) return;
                                    (e.target as HTMLImageElement).src = "/Ellipse 3226.png";
                                  }}
                                />
                                <span className="text-gray-900 text-sm">{attendee.name}</span>
                              </div>
                            </td>
                            <td className="py-4 px-0 text-gray-600 text-sm">{attendee.email || 'N/A'}</td>
                            <td className="py-4 px-0 text-gray-600 text-sm">{attendee.phone || 'N/A'}</td>
                            <td className="py-4 px-0 text-gray-600 text-sm">{attendee.member_id || 'N/A'}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-gray-500">
                            No participants found.
                          </td>
                        </tr>
                      )
                    ) : activeTab === "media" ? (
                      foldersLoading && folders.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center">
                            <div className="flex items-center justify-center">
                              <Loader2 className="w-6 h-6 animate-spin mr-2" />
                              Loading folders...
                            </div>
                          </td>
                        </tr>
                      ) : paginatedData.length > 0 ? (
                        (paginatedData as any[]).map((folder) => (
                          <tr
                            key={folder._id}
                            className="border-b border-gray-100 hover:bg-gray-50"
                          >
                            <td className="py-4 px-0">
                              <div className="flex items-center">
                                <Folder className="w-5 h-5 text-blue-600 mr-3" />
                                <span className="text-gray-900 text-sm">{folder.name}</span>
                              </div>
                            </td>
                            <td className="py-4 px-0 text-gray-600 text-sm">
                              {formatFolderDate(folder.updatedAt)}
                            </td>
                            <td className="py-4 px-0 text-gray-600 text-sm">
                              {formatFolderSize(folder)}
                            </td>
                            <td className="py-4 px-0">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="p-1 h-8 w-8 hover:bg-gray-100"
                                  onClick={() => handleViewFolder(folder._id, folder.name)}
                                >
                                  <Eye className="w-4 h-4 text-gray-500" />
                                </Button>
                                <DropdownMenu
                                  trigger={
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="p-1 h-8 w-8 hover:bg-gray-100"
                                    >
                                      <MoreHorizontal className="w-4 h-4 text-gray-500" />
                                    </Button>
                                  }
                                >
                                  <DropdownMenuItem
                                    onClick={() => handleEditFolder(folder)}
                                    className="flex items-center gap-2 px-3 py-2 text-sm"
                                  >
                                    <Edit className="w-4 h-4" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleDeleteFolder(folder)}
                                    className="flex items-center gap-2 px-3 py-2 text-sm text-red-600"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-gray-500">
                            No folders found. Create your first folder to organize media files.
                          </td>
                        </tr>
                      )
                    ) : (
                      paginatedData.length > 0 ? (
                        (paginatedData as any[]).map((person, index) => (
                          <tr
                            key={`${person.name}-${index}`}
                            className="border-b border-gray-100 hover:bg-gray-50"
                          >
                            <td className="py-4 px-0">
                              <div className="flex items-center">
                                <img
                                  src={person.image || "/Ellipse 3226.png"}
                                  alt={person.name}
                                  className="w-8 h-8 rounded-full mr-3"
                                  onError={(e) => {
                                    // Prevent infinite loop
                                    if ((e.target as HTMLImageElement).src.includes("Ellipse 3226.png")) return;
                                    (e.target as HTMLImageElement).src = "/Ellipse 3226.png";
                                  }}
                                />
                                <span className="text-gray-900 text-sm">{getLocalizedText(person.name)}</span>
                              </div>
                            </td>
                            <td className="py-4 px-0 text-gray-600 text-sm">{getLocalizedText(person.designation) || 'N/A'}</td>
                            <td className="py-4 px-0 text-gray-600 text-sm">
                              {getLocalizedText(person.role) || (person.type === 'speaker' ? 'Speaker' : 'Guest')}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="py-8 text-center text-gray-500">
                            No guests or speakers found.
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-6">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Rows per page:</span>
                  <select
                    value={rowsPerPage}
                    onChange={(e) => setRowsPerPage(Number(e.target.value))}
                    className="border border-gray-300 rounded px-2 py-1 text-sm"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500">
                    {startIndex + 1}-{Math.min(startIndex + rowsPerPage, currentData.length)} of {currentData.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="p-1 h-8 w-8"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="p-1 h-8 w-8"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Folder Modal */}
      <AddFolderModal
        isOpen={isAddFolderModalOpen}
        onClose={() => setIsAddFolderModalOpen(false)}
        onSave={handleSaveFolder}
      />

      {/* Edit Folder Modal */}
      <EditFolderModal
        isOpen={isEditFolderModalOpen}
        onClose={() => {
          setIsEditFolderModalOpen(false)
          setEditingFolder(null)
        }}
        onSave={handleUpdateFolder}
        folder={editingFolder}
        isLoading={updateFolderMutation.isPending}
      />

      {/* Upload Media Modal */}
      <UploadMediaModal
        isOpen={isUploadMediaModalOpen}
        onClose={() => setIsUploadMediaModalOpen(false)}
        onUpload={handleUploadFiles}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={isDeleteConfirmModalOpen}
        onClose={() => {
          setIsDeleteConfirmModalOpen(false)
          setDeletingFolder(null)
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Folder"
        message={`Are you sure you want to delete "${deletingFolder?.name}"? This action cannot be undone and all files in this folder will be permanently removed.`}
        confirmText={deleteFolderMutation.isPending ? "Deleting..." : "Delete"}
        cancelText="Cancel"
        disabled={deleteFolderMutation.isPending}
      />
    </div>
  )
}