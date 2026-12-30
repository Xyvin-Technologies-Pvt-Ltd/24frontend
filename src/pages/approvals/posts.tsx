import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { TopBar } from '@/components/custom/top-bar'
import { ConfirmationModal } from '@/components/custom/confirmation-modal'
import { ViewPostModal } from '@/components/custom/approvals/view-post-modal'
import { usePosts, useApprovePost, useRejectPost, usePostAnalytics } from '@/hooks/usePosts'
import type { Post } from '@/types/post'

import {
  Search,
  MoreHorizontal,
  Eye,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
  BadgeCheck,
  // TrendingUp,
  // TrendingDown,
} from 'lucide-react'

export function PostsApprovalPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [username, setUsername] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  // Fetch posts (pending by default)
  const { data, isLoading } = usePosts({
    page_no: currentPage,
    limit: rowsPerPage,
    search: searchTerm,
    username,
  })
  const { data: analyticsData } = usePostAnalytics()

  const approveMutation = useApprovePost()
  const rejectMutation = useRejectPost()

  const paginatedPosts = data?.data || []
  const totalCount = data?.total_count || 0
  const analytics = analyticsData?.data
  const totalPosts = analytics?.total_posts
  const pendingPosts = analytics?.pending_posts
  const totalPages = Math.max(1, Math.ceil(totalCount / rowsPerPage))
  const startIndex = (currentPage - 1) * rowsPerPage

  // const formatGrowth = (growth?: number) => {
  //   const value = Number.isFinite(growth) ? Number(growth) : 0
  //   return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
  // }

  // const getTrendStyles = (trend?: 'up' | 'down' | 'neutral') => {
  //   if (trend === 'down') return 'text-rose-600'
  //   if (trend === 'up') return 'text-emerald-600'
  //   return 'text-gray-600'
  // }

  const handleViewPost = (post: Post) => {
    setSelectedPost(post)
    setShowViewModal(true)
  }

  const handleApproveClick = (post: Post) => {
    setSelectedPost(post)
    setShowApproveModal(true)
  }

  const handleRejectClick = (post: Post) => {
    setSelectedPost(post)
    setShowRejectModal(true)
  }

  const handleConfirmApprove = async () => {
    if (selectedPost) {
      await approveMutation.mutateAsync(selectedPost._id)
      setShowApproveModal(false)
      setSelectedPost(null)
    }
  }

  const handleConfirmReject = async () => {
    if (selectedPost) {
      await rejectMutation.mutateAsync({ id: selectedPost._id, reason: rejectReason })
      setShowRejectModal(false)
      setSelectedPost(null)
      setRejectReason('')
    }
  }

  const handleCloseModals = () => {
    setShowApproveModal(false)
    setShowRejectModal(false)
    setShowViewModal(false)
    setSelectedPost(null)
    setRejectReason('')
  }

  const clearFilters = () => {
    setUsername('')
    setSearchTerm('')
    setCurrentPage(1)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge className="bg-orange-100 text-orange-600 hover:bg-orange-200 text-xs px-3 py-1 rounded-full">
            Pending
          </Badge>
        )
      case 'approved':
        return (
          <Badge className="bg-green-100 text-green-600 hover:bg-green-200 text-xs px-3 py-1 rounded-full">
            Approved
          </Badge>
        )
      case 'rejected':
        return (
          <Badge className="bg-red-100 text-red-600 hover:bg-red-200 text-xs px-3 py-1 rounded-full">
            Rejected
          </Badge>
        )
      default:
        return (
          <Badge className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full">
            {status}
          </Badge>
        )
    }
  }

  return (
    <div className="flex flex-col h-screen">
      <TopBar />

      {/* Main content with top padding to account for fixed header */}
      <div className="flex-1 pt-[100px] pr-8 pb-8 pl-0 bg-gray-50 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-semibold text-gray-900">Post Approval</h1>
        </div>

        {/* Stats Cards */}
        <div className="flex gap-6 mb-8">
          <div className="bg-[#EDEEFC] rounded-2xl p-6 border border-gray-200 min-w-[240px]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Posts</p>
                <p className="text-3xl font-semibold text-gray-900">{totalPosts?.value ?? 0}</p>
              </div>
              {/* <div className={`flex items-center ${getTrendStyles(totalPosts?.trend)}`}>
                {totalPosts?.trend === 'up' && <TrendingUp className="w-4 h-4 mr-1" />}
                {totalPosts?.trend === 'down' && <TrendingDown className="w-4 h-4 mr-1" />}
                <span className="text-sm font-medium">{formatGrowth(totalPosts?.growth)}</span>
              </div> */}
            </div>
          </div>

          <div className="bg-[#E6F1FD] rounded-2xl p-6 border border-gray-200 min-w-[240px]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Pending Approval</p>
                <p className="text-3xl font-semibold text-gray-900">{pendingPosts?.value ?? 0}</p>
              </div>
              {/* <div className={`flex items-center ${getTrendStyles(pendingPosts?.trend)}`}>
                {pendingPosts?.trend === 'up' && <TrendingUp className="w-4 h-4 mr-1" />}
                {pendingPosts?.trend === 'down' && <TrendingDown className="w-4 h-4 mr-1" />}
                <span className="text-sm font-medium">{formatGrowth(pendingPosts?.growth)}</span>
              </div> */}
            </div>
          </div>
        </div>

        {/* Main Table Card */}
        <div className="bg-white rounded-2xl border border-gray-200 relative">
          {/* Search Bar */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-end">
              <div className="relative w-80">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search posts"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="pl-10 border-[#B3B3B3] focus:border-[#B3B3B3] rounded-full"
                />
              </div>
              <Button
                variant="outline"
                className="ml-4 border-[#B3B3B3] hover:border-[#B3B3B3] rounded-lg"
                onClick={() => setShowFilters(true)}
              >
                <SlidersHorizontal className="w-4 h-4 text-[#B3B3B3]" />
              </Button>
            </div>
          </div>

          {/* Filter Sidebar overlay */}
          {showFilters && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-end">
              <div className="bg-white w-80 h-full shadow-lg rounded-l-2xl flex flex-col">
                <div className="p-6 flex-1">
                  {/* Header */}
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-medium text-gray-900">Filter by</h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowFilters(false)}
                      className="p-1 h-8 w-8"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Filter Options */}
                  <div className="space-y-6">
                    {/* User Name Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        User Name
                      </label>
                      <Input
                        placeholder="Type username"
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value)
                          setCurrentPage(1)
                        }}
                        className="rounded-2xl"
                      />
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="p-6">
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={clearFilters}
                      className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full"
                    >
                      Reset
                    </Button>
                    <Button
                      onClick={() => setShowFilters(false)}
                      className="flex-1 bg-black hover:bg-gray-800 text-white rounded-full"
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Posts Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-white">
                <tr>
                  <th className="text-left py-4 px-6 font-medium text-gray-600 text-sm whitespace-nowrap">User Name</th>
                  <th className="text-left py-4 px-6 font-medium text-gray-600 text-sm whitespace-nowrap">Caption</th>
                  <th className="text-left py-4 px-6 font-medium text-gray-600 text-sm whitespace-nowrap">Media</th>
                  <th className="text-left py-4 px-6 font-medium text-gray-600 text-sm whitespace-nowrap">Status</th>
                  <th className="text-left py-4 px-6 font-medium text-gray-600 text-sm whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-8 text-gray-400"
                    >
                      Loading...
                    </td>
                  </tr>
                ) : paginatedPosts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-8 text-gray-400"
                    >
                      No pending posts found
                    </td>
                  </tr>
                ) : (
                  paginatedPosts.map((post, index) => (
                    <tr
                      key={post._id}
                      className={`border-b border-gray-100 hover:bg-gray-50 ${index % 2 === 1 ? 'bg-[#FAFAFA]' : 'bg-white'
                        }`}
                    >
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 text-gray-900 text-sm font-medium">
                          <span>{post.author?.name || 'Unknown User'}</span>
                          {post.author?.is_verified && (
                            <BadgeCheck className="w-4 h-4 text-blue-600 shrink-0" />
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 max-w-xs">
                        <div className="text-gray-600 text-sm truncate">
                          {post.content}
                        </div>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        {post.media && (
                          <div className="w-16 h-12 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                            {post.type === 'video' ? (
                              <video
                                src={post.media}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <img
                                src={post.media}
                                alt={post.mediaAlt || 'Media'}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        {getStatusBadge(post.status)}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-1 h-8 w-8"
                            onClick={() => handleViewPost(post)}
                          >
                            <Eye className="w-4 h-4 text-gray-400" />
                          </Button>
                          <DropdownMenu
                            trigger={
                              <Button
                                variant="ghost"
                                size="sm"
                                className="p-1 h-8 w-8"
                              >
                                <MoreHorizontal className="w-4 h-4 text-gray-400" />
                              </Button>
                            }
                          >
                            <DropdownMenuItem
                              className="flex items-center gap-2 px-3 py-2 text-sm"
                              onClick={() => handleApproveClick(post)}
                            >
                              Approve
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="flex items-center gap-2 px-3 py-2 text-sm"
                              onClick={() => handleRejectClick(post)}
                            >
                              Reject
                            </DropdownMenuItem>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Rows per page:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value))
                  setCurrentPage(1)
                }}
                className="border border-gray-300 rounded px-2 py-1 text-sm"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                {totalCount === 0 ? 0 : startIndex + 1}-
                {Math.min(startIndex + rowsPerPage, totalCount)} of {totalCount}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={currentPage === 1}
                  className="p-1 h-8 w-8"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(totalPages, prev + 1)
                    )
                  }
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

      {/* Modals */}
      <ViewPostModal
        isOpen={showViewModal}
        onClose={handleCloseModals}
        post={selectedPost}
      />

      <ConfirmationModal
        isOpen={showApproveModal}
        onClose={handleCloseModals}
        onConfirm={handleConfirmApprove}
        title="Approve Post"
        message="Are you sure you want to approve this post?"
        confirmText="Confirm"
        cancelText="Cancel"
      />

      <div className={`fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center ${showRejectModal ? '' : 'hidden'}`}>
        <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-xl">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Reject Post</h2>
          <p className="text-gray-600 mb-4">Are you sure you want to reject this post? You can optionally provide a reason.</p>
          <Input
            placeholder="Reason for rejection (optional)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="mb-8 rounded-2xl"
          />
          
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={handleCloseModals}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-300 rounded-full py-3"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmReject}
              disabled={rejectMutation.isPending}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-full py-3 flex items-center justify-center"
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
