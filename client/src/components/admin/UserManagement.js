import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../utils/api';
import { formatDate, USER_ROLES } from '../../utils/helpers';
import LoadingSpinner from '../common/LoadingSpinner';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [bulkAction, setBulkAction] = useState('');

  useEffect(() => {
    fetchUsers();
  }, [filters, pagination.page]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await adminAPI.getUsers({
        ...filters,
        page: pagination.page,
        limit: pagination.limit
      });

      if (response.success) {
        setUsers(response.data.users);
        setPagination(prev => ({
          ...prev,
          total: response.data.total,
          totalPages: response.data.totalPages
        }));
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load users. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (field) => {
    setFilters(prev => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleSelectUser = (userId) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    setSelectedUsers(
      selectedUsers.length === users.length 
        ? [] 
        : users.map(user => user.id)
    );
  };

  const handleUserAction = async (action, userId) => {
    try {
      setError('');
      
      let response;
      switch (action) {
        case 'activate':
          response = await adminAPI.updateUserStatus(userId, 'active');
          break;
        case 'suspend':
          response = await adminAPI.updateUserStatus(userId, 'suspended');
          break;
        case 'delete':
          if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            response = await adminAPI.deleteUser(userId);
          }
          break;
        default:
          return;
      }

      if (response && response.success) {
        fetchUsers();
        setSelectedUsers([]);
      }
    } catch (err) {
      console.error('Error performing user action:', err);
      setError('Failed to perform action. Please try again.');
    }
  };

  const handleBulkAction = async () => {
    if (!bulkAction || selectedUsers.length === 0) return;

    try {
      setError('');
      
      const promises = selectedUsers.map(userId => 
        handleUserAction(bulkAction, userId)
      );

      await Promise.all(promises);
      setBulkAction('');
      setSelectedUsers([]);
    } catch (err) {
      console.error('Error performing bulk action:', err);
      setError('Failed to perform bulk action. Please try again.');
    }
  };

  const viewUserDetails = (user) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const getSortIcon = (field) => {
    if (filters.sortBy !== field) return 'fas fa-sort';
    return filters.sortOrder === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down';
  };

  const getUserStatusBadge = (status) => {
    const statusConfig = {
      active: { class: 'success', icon: 'check-circle', text: 'Active' },
      suspended: { class: 'warning', icon: 'pause-circle', text: 'Suspended' },
      inactive: { class: 'secondary', icon: 'circle', text: 'Inactive' }
    };

    const config = statusConfig[status] || statusConfig.inactive;
    
    return (
      <span className={`badge badge-${config.class}`}>
        <i className={`fas fa-${config.icon}`}></i>
        {config.text}
      </span>
    );
  };

  const getRoleBadge = (role) => {
    const roleConfig = {
      admin: { class: 'danger', icon: 'crown' },
      recruiter: { class: 'primary', icon: 'building' },
      applicant: { class: 'info', icon: 'user' }
    };

    const config = roleConfig[role] || roleConfig.applicant;
    
    return (
      <span className={`badge badge-${config.class}`}>
        <i className={`fas fa-${config.icon}`}></i>
        {role.charAt(0).toUpperCase() + role.slice(1)}
      </span>
    );
  };

  if (loading && users.length === 0) {
    return <LoadingSpinner message="Loading users..." />;
  }

  return (
    <div className="user-management">
      <div className="container">
        {/* Header */}
        <div className="page-header">
          <div className="header-content">
            <h1>
              <i className="fas fa-users-cog"></i>
              User Management
            </h1>
            <p>Manage user accounts, roles, and permissions</p>
          </div>
          <div className="header-actions">
            <button className="btn btn-primary">
              <i className="fas fa-user-plus"></i>
              Add User
            </button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="alert alert-error">
            <i className="fas fa-exclamation-triangle"></i>
            <span>{error}</span>
          </div>
        )}

        {/* Filters */}
        <div className="filters-section">
          <div className="filters-grid">
            <div className="filter-group">
              <label htmlFor="search" className="filter-label">
                <i className="fas fa-search"></i>
                Search Users
              </label>
              <input
                type="text"
                id="search"
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Search by name, email, or company..."
                className="form-input"
              />
            </div>

            <div className="filter-group">
              <label htmlFor="role" className="filter-label">
                <i className="fas fa-user-tag"></i>
                Role
              </label>
              <select
                id="role"
                name="role"
                value={filters.role}
                onChange={handleFilterChange}
                className="form-select"
              >
                <option value="">All Roles</option>
                {Object.entries(USER_ROLES).map(([key, value]) => (
                  <option key={key} value={value}>{value.charAt(0).toUpperCase() + value.slice(1)}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="status" className="filter-label">
                <i className="fas fa-toggle-on"></i>
                Status
              </label>
              <select
                id="status"
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
                className="form-select"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="filter-group">
              <button 
                onClick={() => {
                  setFilters({
                    search: '',
                    role: '',
                    status: '',
                    sortBy: 'createdAt',
                    sortOrder: 'desc'
                  });
                  setPagination(prev => ({ ...prev, page: 1 }));
                }}
                className="btn btn-outline-secondary"
              >
                <i className="fas fa-times"></i>
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedUsers.length > 0 && (
          <div className="bulk-actions">
            <div className="bulk-info">
              <span>{selectedUsers.length} user(s) selected</span>
            </div>
            <div className="bulk-controls">
              <select
                value={bulkAction}
                onChange={(e) => setBulkAction(e.target.value)}
                className="form-select"
              >
                <option value="">Choose Action</option>
                <option value="activate">Activate</option>
                <option value="suspend">Suspend</option>
                <option value="delete">Delete</option>
              </select>
              <button
                onClick={handleBulkAction}
                disabled={!bulkAction}
                className="btn btn-warning"
              >
                <i className="fas fa-play"></i>
                Apply
              </button>
            </div>
          </div>
        )}

        {/* Users Table */}
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th className="checkbox-col">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={selectedUsers.length === users.length && users.length > 0}
                      onChange={handleSelectAll}
                      className="checkbox-input"
                    />
                    <span className="checkbox-custom"></span>
                  </label>
                </th>
                <th 
                  className="sortable"
                  onClick={() => handleSort('firstName')}
                >
                  User
                  <i className={getSortIcon('firstName')}></i>
                </th>
                <th 
                  className="sortable"
                  onClick={() => handleSort('email')}
                >
                  Email
                  <i className={getSortIcon('email')}></i>
                </th>
                <th 
                  className="sortable"
                  onClick={() => handleSort('role')}
                >
                  Role
                  <i className={getSortIcon('role')}></i>
                </th>
                <th 
                  className="sortable"
                  onClick={() => handleSort('status')}
                >
                  Status
                  <i className={getSortIcon('status')}></i>
                </th>
                <th 
                  className="sortable"
                  onClick={() => handleSort('createdAt')}
                >
                  Joined
                  <i className={getSortIcon('createdAt')}></i>
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center">
                    <LoadingSpinner size="small" />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-state">
                    <i className="fas fa-users"></i>
                    <p>No users found</p>
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={selectedUsers.includes(user.id)}
                          onChange={() => handleSelectUser(user.id)}
                          className="checkbox-input"
                        />
                        <span className="checkbox-custom"></span>
                      </label>
                    </td>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar">
                          {user.profilePicture ? (
                            <img src={user.profilePicture} alt={user.firstName} />
                          ) : (
                            <div className="avatar-placeholder">
                              {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="user-info">
                          <div className="user-name">
                            {user.firstName} {user.lastName}
                          </div>
                          {user.companyName && (
                            <div className="user-company">{user.companyName}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="email-cell">
                        <span className="email">{user.email}</span>
                        {user.emailVerified && (
                          <i className="fas fa-check-circle verified" title="Email Verified"></i>
                        )}
                      </div>
                    </td>
                    <td>{getRoleBadge(user.role)}</td>
                    <td>{getUserStatusBadge(user.status)}</td>
                    <td>
                      <span className="date">{formatDate(user.createdAt)}</span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          onClick={() => viewUserDetails(user)}
                          className="btn btn-sm btn-outline-primary"
                          title="View Details"
                        >
                          <i className="fas fa-eye"></i>
                        </button>
                        
                        {user.status === 'active' ? (
                          <button
                            onClick={() => handleUserAction('suspend', user.id)}
                            className="btn btn-sm btn-outline-warning"
                            title="Suspend User"
                          >
                            <i className="fas fa-pause"></i>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleUserAction('activate', user.id)}
                            className="btn btn-sm btn-outline-success"
                            title="Activate User"
                          >
                            <i className="fas fa-play"></i>
                          </button>
                        )}

                        <button
                          onClick={() => handleUserAction('delete', user.id)}
                          className="btn btn-sm btn-outline-danger"
                          title="Delete User"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="pagination">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 1}
              className="btn btn-outline-primary"
            >
              <i className="fas fa-chevron-left"></i>
              Previous
            </button>

            <div className="pagination-info">
              Page {pagination.page} of {pagination.totalPages} 
              ({pagination.total} total users)
            </div>

            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page === pagination.totalPages}
              className="btn btn-outline-primary"
            >
              Next
              <i className="fas fa-chevron-right"></i>
            </button>
          </div>
        )}
      </div>

      {/* User Details Modal */}
      {showUserModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                <i className="fas fa-user"></i>
                User Details
              </h2>
              <button
                onClick={() => setShowUserModal(false)}
                className="modal-close"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              <div className="user-details-grid">
                <div className="detail-group">
                  <label>Name:</label>
                  <span>{selectedUser.firstName} {selectedUser.lastName}</span>
                </div>

                <div className="detail-group">
                  <label>Email:</label>
                  <span>{selectedUser.email}</span>
                </div>

                <div className="detail-group">
                  <label>Phone:</label>
                  <span>{selectedUser.phone || 'Not provided'}</span>
                </div>

                <div className="detail-group">
                  <label>Role:</label>
                  <span>{getRoleBadge(selectedUser.role)}</span>
                </div>

                <div className="detail-group">
                  <label>Status:</label>
                  <span>{getUserStatusBadge(selectedUser.status)}</span>
                </div>

                <div className="detail-group">
                  <label>Joined:</label>
                  <span>{formatDate(selectedUser.createdAt)}</span>
                </div>

                {selectedUser.companyName && (
                  <>
                    <div className="detail-group">
                      <label>Company:</label>
                      <span>{selectedUser.companyName}</span>
                    </div>

                    {selectedUser.companyWebsite && (
                      <div className="detail-group">
                        <label>Website:</label>
                        <a href={selectedUser.companyWebsite} target="_blank" rel="noopener noreferrer">
                          {selectedUser.companyWebsite}
                        </a>
                      </div>
                    )}
                  </>
                )}

                <div className="detail-group full-width">
                  <label>Last Login:</label>
                  <span>{selectedUser.lastLogin ? formatDate(selectedUser.lastLogin) : 'Never'}</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button 
                onClick={() => setShowUserModal(false)}
                className="btn btn-secondary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;