'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Categories', 'icon', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: '🔐'
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Categories', 'icon');
  }
};