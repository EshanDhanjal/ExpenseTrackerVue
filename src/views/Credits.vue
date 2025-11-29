<script setup lang="ts">
import Zach from '@/assets/Zach.jpg'
import Laiona from '@/assets/Laiona.jpg'
import Eshan from '@/assets/Eshan.jpg'
import Dominic from '@/assets/Dominic.jpg'
import Ivan from '@/assets/Ivan.jpg'
import Ekaterina from '@/assets/Ekaterina.jpg'
import Arthur from '@/assets/Arthur.jpg'
import Ari from '@/assets/Ari.jpg'
</script>

<template>
  <div class="credits-page">
    <div class="credits-content">
      <h2 class="credits-title">Credits</h2>
      <div class="divider"></div>

      <div class="credits-list">
        <div class="credit-item">
          <img :src="Ivan" alt="Ivan Benedychuk" class="credit-image" />
          <h3 class="credit-name">Ivan Benedychuk (Project Manager)</h3>
          <div class="credit-text"> Worked to direct the project and ensure communication among team members. Also contributed to the UML class and use-case diagrams.</div>
        </div>
        <div class="divider-small"></div>

        <div class="credit-item">
          <img :src="Zach" alt="Zachary Ostenberg" class="credit-image" />
          <h3 class="credit-name">Zachary Ostenberg (Programmer)</h3>
          <div class="credit-text">
            Created website prototype and helped with bug fixes, database implementation, and
            general maintenance.
          </div>
        </div>
        <div class="divider-small"></div>

        <div class="credit-item">
          <img :src="Ari" alt="Ari Poggenpohl" class="credit-image" />
          <h3 class="credit-name">Ari Poggenpohl (Programmer)</h3>
          <div class="credit-text">Created, implemented, and maintained the SQL database</div>
        </div>
        <div class="divider-small"></div>

        <div class="credit-item">
          <img :src="Eshan" alt="Eshanyadeep Dhanjal" class="credit-image" />
          <h3 class="credit-name">Eshanyadeep Dhanjal (Programmer)</h3>
          <div class="credit-text">Worked on UI implementation, front end engineering, and general maintenance.</div>
        </div>
        <div class="divider-small"></div>

        <div class="credit-item">
          <img :src="Laiona" alt="Laiona Duncan" class="credit-image" />
          <h3 class="credit-name">Laiona Duncan (Analyst)</h3>
          <div class="credit-text">
            Oversaw requirements gathering, UML design, meeting recordings, and documentation for
            the Expense Tracker project.
          </div>
        </div>
        <div class="divider-small"></div>

        <!-- <div class="credit-item">
          <img :src="Arthur" alt="Arthur Jara Garcia" class="credit-image" />
          <h3 class="credit-name">Arthur Jara Garcia (Designer)</h3>
          <div class="credit-text">• Lorem Ipsum</div>
        </div>
        <div class="divider-small"></div> -->

        <div class="credit-item">
          <img :src="Ekaterina" alt="Ekaterina Krestinskaia" class="credit-image" />
          <h3 class="credit-name">Ekaterina Krestinskaia (Designer)</h3>
          <div class="credit-text">Responsible for creating the UML class diagram</div>
        </div>
        <div class="divider-small"></div>

        <div class="credit-item">
          <img :src="Dominic" alt="Dominic Lima" class="credit-image" />
          <h3 class="credit-name">Dominic Lima (Quality Control)</h3>
          <div class="credit-text">Developed a full suite of automated component tests, performed extensive manual and system level testing and documented the entire QA process. Worked to improve the reliability and functionality of the final application.</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.credits-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.credits-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.credits-title {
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
  margin-bottom: 30px;
}

.credits-list {
  display: flex;
  flex-direction: column;
}

.credit-item {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 20px;
}

.credit-image {
  width: 150px;
  height: 150px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #ddd;
  flex-shrink: 0;
}

.credit-name {
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 8px;
}

.credit-text {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
}

.divider-small {
  height: 1px;
  background: #ddd;
  margin: 20px 0;
}

@media (max-width: 768px) {
  .credit-item {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .credit-text {
    text-align: left;
  }
}
</style>
