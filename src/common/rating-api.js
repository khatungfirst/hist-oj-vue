import axios from 'axios'

const ratingApi = axios.create({
  baseURL: '/rating-api',  // 使用代理路径
  timeout: 10000
})

// 响应拦截器
ratingApi.interceptors.response.use(
  response => {
    const res = response.data
    if (res.code === 200) {
      return res.data
    } else {
      return Promise.reject(new Error(res.message || 'Error'))
    }
  },
  error => {
    return Promise.reject(error)
  }
)

export default {
  // 获取用户 Rating
  getUserRating(uid) {
    return ratingApi.get(`/rating/user/${uid}`)
  },

  // 获取 Rating 历史
  getRatingHistory(uid, page = 1, limit = 20) {
    return ratingApi.get(`/rating/history/${uid}`, {
      params: { page, limit }
    })
  },

  // 获取 Rating 颜色
  getRatingColor(rating) {
    return ratingApi.get(`/rating/color/${rating}`)
  },

  // 获取比赛参赛者 Rating
  getContestParticipantsRating(contestId) {
    return ratingApi.get(`/rating/contest/${contestId}`)
  },

  // 手动触发 Rating 计算（管理员）
  calculateRating(contestId) {
    return ratingApi.post(`/rating/calculate/${contestId}`)
  }
}
