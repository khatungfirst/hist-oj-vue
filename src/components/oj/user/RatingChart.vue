<template>
  <div class="rating-chart">
    <div v-if="loading" class="loading">
      <i class="el-icon-loading"></i> 加载中...
    </div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else-if="chartData.length === 0" class="empty">暂无 Rating 历史</div>
    <div v-else ref="chart" style="width: 100%; height: 400px;"></div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import ratingApi from '@/common/rating-api'
import { getRatingColor } from '@/common/rating-utils'

export default {
  name: 'RatingChart',
  props: {
    uid: {
      type: String,
      required: true
    }
  },
  data() {
    return {
      loading: false,
      error: null,
      chartData: [],
      chart: null
    }
  },
  mounted() {
    this.fetchData()
  },
  beforeDestroy() {
    if (this.chart) {
      this.chart.dispose()
    }
  },
  methods: {
    async fetchData() {
      this.loading = true
      this.error = null
      try {
        const data = await ratingApi.getRatingHistory(this.uid, 1, 100)
        this.chartData = data.records || []
        this.$nextTick(() => {
          this.renderChart()
        })
      } catch (error) {
        this.error = '加载失败: ' + error.message
      } finally {
        this.loading = false
      }
    },
    renderChart() {
      if (!this.$refs.chart || this.chartData.length === 0) return

      this.chart = echarts.init(this.$refs.chart)

      const dates = this.chartData.map(item =>
        new Date(item.contest_time).toLocaleDateString()
      )
      const ratings = this.chartData.map(item => item.new_rating)

      const option = {
        title: {
          text: 'Rating 变化历史',
          left: 'center'
        },
        tooltip: {
          trigger: 'axis',
          formatter: (params) => {
            const data = this.chartData[params[0].dataIndex]
            return `
              <div style="text-align: left;">
                <strong>${data.contest_title}</strong><br/>
                Rating: ${data.old_rating} → ${data.new_rating}<br/>
                变化: ${data.rating_change > 0 ? '+' : ''}${data.rating_change}<br/>
                排名: ${data.rank}
              </div>
            `
          }
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: dates,
          boundaryGap: false
        },
        yAxis: {
          type: 'value',
          name: 'Rating'
        },
        series: [{
          data: ratings,
          type: 'line',
          smooth: true,
          itemStyle: {
            color: '#409EFF'
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.1)' }
            ])
          },
          markPoint: {
            data: [
              { type: 'max', name: '最高' },
              { type: 'min', name: '最低' }
            ]
          }
        }]
      }

      this.chart.setOption(option)

      // 响应式调整
      window.addEventListener('resize', () => {
        if (this.chart) {
          this.chart.resize()
        }
      })
    }
  }
}
</script>

<style scoped>
.rating-chart {
  padding: 20px;
  background: #fff;
  border-radius: 4px;
}
.loading, .error, .empty {
  text-align: center;
  padding: 40px;
  color: #999;
  font-size: 14px;
}
.error {
  color: #f56c6c;
}
.loading i {
  font-size: 24px;
  margin-right: 8px;
}
</style>
