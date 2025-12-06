import api from '@/common/api'
import { mapGetters, mapState } from 'vuex'
import { CONTEST_STATUS, buildContestRankConcernedKey } from '@/common/constants'
import storage from '@/common/storage';
import ratingApi from '@/common/rating-api';
import { getRatingColor } from '@/common/rating-utils';

export default {
  data() {
    return {
      userRatings: new Map(), // 存储用户当前 Rating
      contestRatings: new Map(), // 存储比赛 Rating 变化
    }
  },
  methods: {
    initConcernedList(){
      let key = buildContestRankConcernedKey(this.$route.params.contestID);
      this.concernedList = storage.get(key) || [];
    },
    getContestRankData (page = 1, refresh = false) {
      if (this.showChart && !refresh) {
        this.$refs.chart.showLoading({maskColor: 'rgba(250, 250, 250, 0.8)'})
      }
      let data = {
        currentPage:page,
        limit: this.limit,
        cid: this.$route.params.contestID,
        forceRefresh: this.forceUpdate ? true: false,
        removeStar: !this.showStarUser,
        concernedList:this.concernedList,
        keyword: this.keyword == null? null: this.keyword.trim(),
        containsEnd: this.isContainsAfterContestJudge,
      }
      api.getContestRank(data).then(async res => {
        if (this.showChart && !refresh) {
          this.$refs.chart.hideLoading()
        }
        this.total = res.data.data.total

        // 获取 Rating 数据
        await this.fetchRatingData(res.data.data.records);

        if (page === 1) {
          this.applyToChart(res.data.data.records)
        }
        this.applyToTable(res.data.data.records)
      })
    },
    handleAutoRefresh (status) {
      if (status == true) {
        this.refreshFunc = setInterval(() => {
          this.$store.dispatch('getContestProblems');
          this.getContestRankData(this.page, true);
        }, 10000)
      } else {
        clearInterval(this.refreshFunc)
      }
    },
    updateConcernedList(uid, isConcerned){
      if(isConcerned){
        this.concernedList.push(uid);
      }else{
        var index = this.concernedList.indexOf(uid);
        if (index > -1) {
        this.concernedList.splice(index, 1);
        }
      }
      let key = buildContestRankConcernedKey(this.contestID);
      storage.set(key, this.concernedList);
      this.getContestRankData(this.page, true);
    },
    getRankShowName(rankShowName, username){
      let finalShowName = rankShowName;
      if(rankShowName == null || rankShowName == '' || rankShowName.trim().length == 0){
        finalShowName = username;
      }
      return finalShowName;
    },
    async fetchRatingData(records) {
      if (!records || records.length === 0) return;

      try {
        // 1. 获取比赛参赛者的 Rating 变化（比赛时的数据）
        const contestId = this.$route.params.contestID;
        const contestRatingData = await ratingApi.getContestParticipantsRating(contestId);

        // 存储比赛 Rating 变化
        contestRatingData.forEach(item => {
          this.contestRatings.set(item.uid, {
            oldRating: item.oldRating,
            newRating: item.newRating,
            ratingChange: item.ratingChange,
          });
        });

        // 2. 批量获取用户当前 Rating（用于用户名着色）
        const usernames = records.map(r => r.username);
        const ratingPromises = usernames.map(username =>
          ratingApi.getUserRating(username).catch(() => null)
        );
        const ratingsData = await Promise.all(ratingPromises);

        // 存储用户当前 Rating
        ratingsData.forEach((data, index) => {
          if (data) {
            this.userRatings.set(usernames[index], {
              rating: data.rating,
              color: data.color,
            });
          }
        });
      } catch (error) {
        console.error('获取 Rating 数据失败:', error);
      }
    },
    getUserRatingColor(username) {
      const ratingInfo = this.userRatings.get(username);
      if (ratingInfo) {
        return ratingInfo.color;
      }
      // 默认颜色
      return getRatingColor(1500);
    },
    getRatingChange(username) {
      const contestRating = this.contestRatings.get(username);
      if (contestRating && contestRating.ratingChange !== undefined) {
        return contestRating.ratingChange;
      }
      return null;
    }
  },
  computed: {
    ...mapGetters(['isContestAdmin','userInfo', "isContainsAfterContestJudge"]),
    ...mapState({
      'contest': state => state.contest.contest,
      'contestProblems': state => state.contest.contestProblems
    }),
    showChart: {
      get () {
        return this.$store.state.contest.itemVisible.chart
      },
      set (value) {
        this.$store.commit('changeContestItemVisible', {chart: value})
      }
    },
    showStarUser:{
      get () {
        return !this.$store.state.contest.removeStar
      },
      set (value) {
        this.$store.commit('changeRankRemoveStar', {value: !value})
      }
    },
    showTable: {
      get () {
        return this.$store.state.contest.itemVisible.table
      },
      set (value) {
        this.$store.commit('changeContestItemVisible', {table: value})
      }
    },
    forceUpdate: {
      get () {
        return this.$store.state.contest.forceUpdate
      },
      set (value) {
        this.$store.commit('changeRankForceUpdate', {value: value})
      }
    },
    concernedList:{
      get () {
        return this.$store.state.contest.concernedList
      },
      set (value) {
        this.$store.commit('changeConcernedList', {value: value})
      }
    },
    refreshDisabled () {
      return this.contest.status == CONTEST_STATUS.ENDED
    }
  },
  beforeDestroy () {
    clearInterval(this.refreshFunc)
  }
}
