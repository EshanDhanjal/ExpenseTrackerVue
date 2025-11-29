<script setup lang="ts">
import Ivan from '@/assets/Ivan.jpg'
import Eshan from '@/assets/Eshan.jpg'
import Laiona from '@/assets/Laiona.jpg'
import Arthur from '@/assets/Arthur.jpg'
import Ekaterina from '@/assets/Ekaterina.jpg'
import Dominic from '@/assets/Dominic.jpg'
import Zach from '@/assets/Zach.jpg'
import Ari from '@/assets/Ari.jpg'
</script>

<template>
  <div class="about-page">
    <div class="about-content">
      <h2 class="about-title">About</h2>
      <div class="divider"></div>

      <div class="team-grid">
        <div class="team-column">
          <div class="team-member">
            <img :src="Ivan" alt="Ivan Benedychuk" class="member-image" />
            <h3 class="member-name">Ivan Benedychuk</h3>
            <div class="member-text">
              • Current Computer Science Major at California State University: Sacramento<br />
              • Design and Digital Media Certificate and Game Design Certificate from Sacramento
              City College<br />
              • Student Worker at Sacramento City College IT for 1.5 years
            </div>
          </div>
          <div class="divider-small"></div>
          <div class="team-member">
            <img :src="Eshan" alt="Eshanyadeep Dhanjal" class="member-image" />
            <h3 class="member-name">Eshanyadeep Dhanjal</h3>
            <div class="member-text">
              • Computer Science Major at CSU Sacramento<br />
              • Python certification from HackerRank<br />
              • Worked for 2.5 years as a student helper for the DSPS department
            </div>
          </div>
          <div class="divider-small"></div>
          <div class="team-member">
            <img :src="Laiona" alt="Laiona Duncan" class="member-image" />
            <h3 class="member-name">Laiona Duncan</h3>
            <div class="member-text">• Computer Engineering major at Sacramento State</div>
          </div>
          <!-- <div class="divider-small"></div>
          <div class="team-member">
            <img :src="Arthur" alt="Arthur Jara Garcia" class="member-image" />
            <h3 class="member-name">Arthur Jara Garcia</h3>
            <div class="member-text">• Lorem Ipsum</div>
          </div> -->
        </div>

        <div class="team-column">
          <div class="team-member">
            <img :src="Ekaterina" alt="Ekaterina Krestinskaia" class="member-image" />
            <h3 class="member-name">Ekaterina Krestinskaia</h3>
            <div class="member-text">• Current Computer Science Major at California State University: Sacramento<br />
                                    •Associate Degree of Science: Computer Science </div>
          </div>
          <div class="divider-small"></div>
          <div class="team-member">
            <img :src="Dominic" alt="Dominic Lima" class="member-image" />
            <h3 class="member-name">Dominic Lima</h3>
            <div class="member-text">
              • Current Computer Science Major at California State University: Sacramento<br />
              • Cyber Security Analytics Bootcamp Certificate from San Jose State University<br />
              • Google IT Support Professional Certificate<br />
              • AWS Academy Cloud Foundations Certificate
            </div>
          </div>
          <div class="divider-small"></div>
          <div class="team-member">
            <img :src="Zach" alt="Zachary Ostenberg" class="member-image" />
            <h3 class="member-name">Zachary Ostenberg</h3>
            <div class="member-text">
              • Current Computer Science Major at California State University: Sacramento<br />
              • Software Engineering internship at Tricks Folsom(Summer 2025) <br />
              • Relevant Courses: CSC 130:Data Structures and Algorithms, CSC 20: Programming
              Concepts and Methodology, CSC 28:Discrete Structures for Computer Science
            </div>
          </div>
          <div class="divider-small"></div>
          <div class="team-member">
            <img :src="Ari" alt="Ari Poggenpohl" class="member-image" />
            <h3 class="member-name">Ari Poggenpohl</h3>
            <div class="member-text">
              • Computer Science Major at CSU Sacramento<br />
              • Programming experience from middle school and high school<br />
              • Relevant Courses: CSC 130:Data Structures and Algorithms
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.about-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.about-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.about-title {
  font-size: 24px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 10px;
  border-left: 4px solid #3498db;
  padding-left: 15px;
}

.divider {
  height: 1px;
  background: #ddd;
  width: 50%;
  margin-bottom: 30px;
}

.team-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
}

.team-column {
  display: flex;
  flex-direction: column;
}

.team-member {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 20px;
}

.member-image {
  width: 150px;
  height: 150px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #ddd;
  margin-bottom: 12px;
}

.member-name {
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 12px;
}

.member-text {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
  max-width: 300px;
  text-align: left;
}

.divider-small {
  height: 1px;
  background: #ddd;
  width: 100%;
  margin: 20px 0;
}

@media (max-width: 768px) {
  .team-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .divider {
    width: 100%;
  }
}
</style>
