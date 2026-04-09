// src\api\auth.js
import request from '../utils/request'

export const authApi = {
  // 用户登录
  login (data) {
    return request({
      url: '/auth/login',
      method: 'post',
      data
    })
  },

  // 用户注册
  register (data) {
    return request({
      url: '/auth/register',
      method: 'post',
      data
    })
  },

  // 获取用户信息
  getUserInfo () {
    return request({
      url: '/auth/user',
      method: 'get'
    })
  },

  // 修改密码
  changePassword (data) {
    return request({
      url: '/auth/password',
      method: 'put',
      data
    })
  }
}
